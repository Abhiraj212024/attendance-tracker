const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  // SHA-256 hashes of the refresh tokens of active sessions (one per device).
  refreshTokens: { type: [String], default: [] },
  semester: {
    start: { type: String }, // YYYY-MM-DD
    end: { type: String },
  },
});

module.exports = mongoose.model("User", userSchema);
