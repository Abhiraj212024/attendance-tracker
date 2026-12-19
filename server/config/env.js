const isProduction = process.env.NODE_ENV === "production";

const REQUIRED = ["MONGO_URI", "ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"];

const assertEnv = () => {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  if (isProduction && !process.env.CORS_ORIGINS) {
    throw new Error("CORS_ORIGINS must be set in production (comma-separated list of allowed frontend origins)");
  }
};

module.exports = { isProduction, assertEnv };
