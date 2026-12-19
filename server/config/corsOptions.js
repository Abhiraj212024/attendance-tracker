const { isProduction } = require("./env");

const DEV_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const configured = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

const allowedOrigins = new Set(isProduction ? configured : [...configured, ...DEV_ORIGINS]);

const corsOptions = {
  origin: (origin, callback) => {
    // Requests without an Origin header (curl, health checks, same-origin) are allowed;
    // browsers always send Origin on cross-origin requests.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

module.exports = corsOptions;
