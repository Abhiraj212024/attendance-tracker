const jwt = require("jsonwebtoken");

const verifyJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  const token = authHeader.slice("Bearer ".length);

  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
    const userId = decoded?.UserInfo?.id;
    if (err || !userId) {
      // 403 tells the client to refresh its access token and retry.
      return res.status(403).json({ message: "Session expired" });
    }
    req.user = userId;
    next();
  });
};

module.exports = verifyJWT;
