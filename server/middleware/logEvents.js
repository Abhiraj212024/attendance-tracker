const path = require("path");
const fsPromises = require("fs").promises;
const crypto = require("crypto");
const { isProduction } = require("../config/env");

const LOG_DIR = path.join(__dirname, "..", "logs");

// In production, log to stdout/stderr (collected by the hosting platform);
// in development, append to files in ./logs.
const logEvents = async (message, logName) => {
  const line = `${new Date().toISOString()}\t${crypto.randomUUID()}\t${message}\n`;

  if (isProduction || process.env.NODE_ENV === "test") {
    if (process.env.NODE_ENV !== "test") process.stdout.write(`[${logName}] ${line}`);
    return;
  }

  try {
    await fsPromises.mkdir(LOG_DIR, { recursive: true });
    await fsPromises.appendFile(path.join(LOG_DIR, logName), line);
  } catch (error) {
    console.error("Failed to write log:", error);
  }
};

const logger = (req, res, next) => {
  logEvents(`${req.method}\t${req.headers.origin || "-"}\t${req.path}`, "reqLog.txt");
  next();
};

module.exports = { logger, logEvents };
