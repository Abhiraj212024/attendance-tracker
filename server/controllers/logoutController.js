const User = require("../models/User");
const { REFRESH_COOKIE, baseCookieOptions } = require("../config/cookies");
const { hashToken } = require("../utils/tokens");

const handleLogout = async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE];

  if (refreshToken) {
    // Only ends this device's session.
    await User.updateOne(
      { refreshTokens: hashToken(refreshToken) },
      { $pull: { refreshTokens: hashToken(refreshToken) } }
    );
  }

  // Options must match the ones used to set the cookie or browsers ignore the clear.
  res.clearCookie(REFRESH_COOKIE, baseCookieOptions);
  res.sendStatus(204);
};

module.exports = { handleLogout };
