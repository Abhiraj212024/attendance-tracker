const mongoose = require("mongoose");

const connectDB = (uri = process.env.MONGO_URI) =>
  mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

module.exports = connectDB;
