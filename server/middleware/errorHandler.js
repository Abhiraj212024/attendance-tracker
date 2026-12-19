const { logEvents } = require("./logEvents");

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Malformed JSON bodies, oversize payloads, etc. from express.json()
  const status = Number(err.status || err.statusCode);
  if (status >= 400 && status < 500) {
    const message = err.type === "entity.parse.failed" ? "Invalid JSON body" : err.expose ? err.message : "Bad request";
    return res.status(status).json({ message });
  }

  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: "Invalid data" });
  }

  logEvents(`${err.name}: ${err.message}`, "errorLog.txt");
  if (process.env.NODE_ENV !== "test") console.error(err);
  // Never leak internal error details to clients.
  return res.status(500).json({ message: "Something went wrong. Please try again." });
};

module.exports = errorHandler;
