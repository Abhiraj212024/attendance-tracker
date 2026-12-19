import axios from "axios";

const baseURL = (import.meta.env.VITE_API_URL || "http://localhost:5001").replace(/\/$/, "");

const config = {
  baseURL,
  withCredentials: true, // send the httpOnly refresh-token cookie
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
};

/** For public endpoints: login, register, refresh, logout. */
export const publicApi = axios.create(config);

/** For authenticated endpoints. Attaches the access token and refreshes it when it expires. */
export const api = axios.create(config);

let accessToken = null;
let refreshPromise = null;
let onSessionRefreshed = () => {};
let onSessionExpired = () => {};

export const setAccessToken = (token) => {
  accessToken = token;
};

export const setSessionHandlers = ({ refreshed, expired }) => {
  onSessionRefreshed = refreshed;
  onSessionExpired = expired;
};

/** Gets a new access token from the refresh cookie. Concurrent callers share one request. */
export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = publicApi
      .post("/refresh")
      .then((res) => {
        setAccessToken(res.data.accessToken);
        return res.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.request.use((req) => {
  if (accessToken) req.headers.Authorization = `Bearer ${accessToken}`;
  return req;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if ((status === 401 || status === 403) && original && !original._retried) {
      original._retried = true;
      try {
        const data = await refreshSession();
        onSessionRefreshed(data);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        setAccessToken(null);
        onSessionExpired();
      }
    }
    return Promise.reject(error);
  }
);

/** Turns an axios error into a message that can be shown to the user. */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  if (error?.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
  if (error && !error.response) return "Can't reach the server. Check your connection and try again.";
  return fallback;
};
