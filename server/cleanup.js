// One-off maintenance script: removes attendance records that point at no course.
// Usage: node cleanup.js
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const AttendanceDay = require("./models/AttendanceDay");

async function cleanup() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const result = await AttendanceDay.updateMany({}, { $pull: { records: { course: null } } });
    console.log(`Cleaned up ${result.modifiedCount} attendance days`);
  } catch (error) {
    console.error("Error:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

cleanup();
