const bcrypt = require("bcrypt");
const User = require("../models/User");
const { normalizeEmail, isValidEmail, EMAIL_COLLATION } = require("../utils/validation");

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72; // bcrypt ignores bytes beyond 72

const handleRegistration = async (req, res) => {
  const { name, email, password } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = normalizeEmail(email);

  if (!cleanName || !cleanEmail || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }
  if (cleanName.length > 80) {
    return res.status(400).json({ message: "Name must be at most 80 characters" });
  }
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }
  if (password.length < MIN_PASSWORD || Buffer.byteLength(password) > MAX_PASSWORD) {
    return res.status(400).json({ message: `Password must be between ${MIN_PASSWORD} and ${MAX_PASSWORD} characters` });
  }

  const duplicate = await User.findOne({ email: cleanEmail }).collation(EMAIL_COLLATION).lean();
  if (duplicate) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    await User.create({ name: cleanName, email: cleanEmail, password: hashedPassword });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }
    throw error;
  }

  res.status(201).json({ message: "Account created" });
};

module.exports = { handleRegistration };
