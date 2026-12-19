const { isProduction } = require("./env");

const REFRESH_COOKIE = "jwt";
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// When the frontend and API live on different sites (e.g. *.vercel.app and
// *.onrender.com) the cookie must be SameSite=None; Secure. Override with
// COOKIE_SAMESITE=lax|strict when both are served from the same site.
const sameSite = (process.env.COOKIE_SAMESITE || (isProduction ? "none" : "lax")).toLowerCase();

const baseCookieOptions = {
  httpOnly: true,
  secure: isProduction || sameSite === "none",
  sameSite,
  path: "/",
};

const refreshCookieOptions = { ...baseCookieOptions, maxAge: REFRESH_TOKEN_TTL_MS };

module.exports = { REFRESH_COOKIE, REFRESH_TOKEN_TTL_MS, baseCookieOptions, refreshCookieOptions };
