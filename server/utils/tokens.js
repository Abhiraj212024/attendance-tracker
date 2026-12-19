const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { REFRESH_TOKEN_TTL_MS } = require("../config/cookies");

const ACCESS_TOKEN_TTL = "15m";
const MAX_SESSIONS = 10;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const signAccessToken = (user) =>
  jwt.sign({ UserInfo: { id: String(user._id), email: user.email } }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL,
  });

const signRefreshToken = (user) =>
  jwt.sign({ sub: String(user._id) }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: Math.floor(REFRESH_TOKEN_TTL_MS / 1000),
    jwtid: crypto.randomUUID(), // makes every token unique, even within the same second
  });

/** Adds a session (hashed refresh token) to the user, keeping at most MAX_SESSIONS. */
const addSession = (user, refreshToken) => {
  const tokens = [...(user.refreshTokens || []), hashToken(refreshToken)];
  user.refreshTokens = tokens.slice(-MAX_SESSIONS);
};

const publicUser = (user) => ({ name: user.name, email: user.email });

module.exports = { hashToken, signAccessToken, signRefreshToken, addSession, publicUser };
