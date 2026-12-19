import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./auth-context";
import { publicApi, refreshSession, setAccessToken, setSessionHandlers } from "../api/client";

export default function AuthProvider({ children }) {
  // status: "loading" until the initial silent refresh finishes
  const [status, setStatus] = useState("loading");
  const [user, setUser] = useState(null);

  const signedIn = useCallback((data) => {
    setAccessToken(data.accessToken);
    setUser(data.user ?? null);
    setStatus("authenticated");
  }, []);

  const signedOut = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setStatus("anonymous");
  }, []);

  useEffect(() => {
    setSessionHandlers({ refreshed: signedIn, expired: signedOut });

    // Restore the session from the refresh cookie on page load.
    refreshSession().then(signedIn, signedOut);
  }, [signedIn, signedOut]);

  const login = useCallback(
    async (email, password) => {
      const res = await publicApi.post("/login", { email, password });
      signedIn(res.data);
    },
    [signedIn]
  );

  const register = useCallback(async ({ name, email, password }) => {
    await publicApi.post("/register", { name, email, password });
  }, []);

  const logout = useCallback(async () => {
    try {
      await publicApi.post("/logout");
    } catch {
      // Even if the request fails, forget the session locally.
    }
    signedOut();
  }, [signedOut]);

  const value = useMemo(
    () => ({ status, user, isAuthenticated: status === "authenticated", login, register, logout }),
    [status, user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
