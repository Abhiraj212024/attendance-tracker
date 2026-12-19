const mongoose = require("mongoose");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");

const isValidEmail = (email) => email.length <= 254 && EMAIL_RE.test(email);

const isObjectId = (id) => typeof id === "string" && mongoose.isValidObjectId(id) && /^[a-f\d]{24}$/i.test(id);

const isNonNegInt = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

// Case-insensitive match so accounts created before emails were normalised still work.
const EMAIL_COLLATION = { locale: "en", strength: 2 };

module.exports = { normalizeEmail, isValidEmail, isObjectId, isNonNegInt, EMAIL_COLLATION };
