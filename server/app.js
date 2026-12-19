const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const corsOptions = require("./config/corsOptions");
const { isProduction } = require("./config/env");
const { logger } = require("./middleware/logEvents");
const errorHandler = require("./middleware/errorHandler");
const verifyJWT = require("./middleware/verifyJWT");
const rateLimit = require("./middleware/rateLimit");

const app = express();

app.disable("x-powered-by");
// Behind a reverse proxy (Render, Railway, Heroku, Nginx...) this makes req.ip
// the real client IP, which the rate limiter relies on.
const trustProxy = process.env.TRUST_PROXY;
app.set(
  "trust proxy",
  trustProxy === undefined || trustProxy === ""
    ? (isProduction ? 1 : 0)
    : /^\d+$/.test(trustProxy)
    ? Number(trustProxy)
    : trustProxy === "true"
    ? true
    : trustProxy === "false"
    ? false
    : trustProxy // e.g. "loopback" or a list of IPs/subnets
);

app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  });
  next();
});

app.use(cors(corsOptions));
app.use(logger);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/health", (req, res) => res.json({ status: "ok" }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const refreshLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });

// Public routes
app.use("/register", authLimiter, require("./routes/register"));
app.use("/login", authLimiter, require("./routes/login"));
app.use("/refresh", refreshLimiter, require("./routes/refresh"));
app.use("/logout", require("./routes/logout"));

// Protected routes
app.use("/semester", verifyJWT, require("./routes/semester"));
app.use("/courses", verifyJWT, require("./routes/courses"));
app.use("/attendance", verifyJWT, require("./routes/attendance"));

app.use((req, res) => res.status(404).json({ message: "Not found" }));
app.use(errorHandler);

module.exports = app;
