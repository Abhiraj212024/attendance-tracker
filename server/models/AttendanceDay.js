const mongoose = require("mongoose");
const { WEEKDAYS } = require("../utils/dates");

// A stored day. Days without a document default to "every scheduled class
// attended". A course may appear in several records on one day (e.g. one
// attended and one missed record) when it has more than one class that day.
const attendanceDaySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  isHoliday: { type: Boolean, default: false },
  overrideDay: { type: String, enum: [...WEEKDAYS, null], default: null },
  records: [
    {
      _id: false,
      course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
      status: { type: String, enum: ["attended", "missed", "cancelled"], required: true },
      count: { type: Number, default: 1, min: 1 },
    },
  ],
});

attendanceDaySchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("AttendanceDay", attendanceDaySchema);
