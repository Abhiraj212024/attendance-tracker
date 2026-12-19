const bcrypt = require("bcrypt");
const User = require("../models/User");
const { refreshCookieOptions, REFRESH_COOKIE } = require("../config/cookies");
const { signAccessToken, signRefreshToken, addSession, publicUser } = require("../utils/tokens");
const { normalizeEmail, EMAIL_COLLATION } = require("../utils/validation");

// Used to keep response time similar whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser-not-a-real-password", 12);

const handleLogin = async (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const foundUser = await User.findOne({ email: cleanEmail }).collation(EMAIL_COLLATION);
  const match = await bcrypt.compare(password, foundUser?.password || DUMMY_HASH);

  if (!foundUser || !match) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const accessToken = signAccessToken(foundUser);
  const refreshToken = signRefreshToken(foundUser);

  addSession(foundUser, refreshToken);
  await foundUser.save();

  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
  res.json({ accessToken, user: publicUser(foundUser) });
};

module.exports = { handleLogin };
