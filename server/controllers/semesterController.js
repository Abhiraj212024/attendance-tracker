const User = require("../models/User");
const { parseDateStr, daysBetween } = require("../utils/dates");

const MAX_SEMESTER_DAYS = 400;

const toSemester = (s) => (s?.start && s?.end ? { start: s.start, end: s.end } : null);

const getSemesterDates = async (req, res) => {
  const foundUser = await User.findById(req.user).select("semester").lean();
  if (!foundUser) return res.status(404).json({ message: "User not found" });
  res.json({ semester: toSemester(foundUser.semester) });
};

const setSemesterDates = async (req, res) => {
  const { start, end } = req.body || {};

  if (!parseDateStr(start) || !parseDateStr(end)) {
    return res.status(400).json({ message: "Start and end must be valid dates (YYYY-MM-DD)" });
  }
  if (start > end) {
    return res.status(400).json({ message: "Start date must be on or before the end date" });
  }
  if (daysBetween(start, end) > MAX_SEMESTER_DAYS) {
    return res.status(400).json({ message: `A semester can be at most ${MAX_SEMESTER_DAYS} days long` });
  }

  const updated = await User.findByIdAndUpdate(
    req.user,
    { $set: { semester: { start, end } } },
    { new: true, projection: { semester: 1 } }
  ).lean();
  if (!updated) return res.status(404).json({ message: "User not found" });

  res.json({ semester: toSemester(updated.semester) });
};

module.exports = { getSemesterDates, setSemesterDates };
