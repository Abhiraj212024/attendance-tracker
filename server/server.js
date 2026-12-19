require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const { assertEnv } = require("./config/env");
const connectDB = require("./config/dbConn");

const PORT = Number(process.env.PORT) || 5001;

const start = async () => {
  try {
    assertEnv();
    await connectDB();
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }

  const app = require("./app");
  const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(() => mongoose.connection.close().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
};

mongoose.connection.on("error", (err) => console.error("MongoDB error:", err.message));
mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected"));

start();
