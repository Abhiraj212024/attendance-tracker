const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { REFRESH_COOKIE, baseCookieOptions } = require("../config/cookies");
const { hashToken, signAccessToken, publicUser } = require("../utils/tokens");
const { isObjectId } = require("../utils/validation");

const handleRefresh = async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE];
  if (!refreshToken) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    res.clearCookie(REFRESH_COOKIE, baseCookieOptions);
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }

  const foundUser = isObjectId(decoded?.sub)
    ? await User.findOne({ _id: decoded.sub, refreshTokens: hashToken(refreshToken) })
    : null;
  if (!foundUser) {
    res.clearCookie(REFRESH_COOKIE, baseCookieOptions);
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }

  res.json({ accessToken: signAccessToken(foundUser), user: publicUser(foundUser) });
};

module.exports = { handleRefresh };
