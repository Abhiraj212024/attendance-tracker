const AttendanceDay = require("../models/AttendanceDay");
const Course = require("../models/Course");
const User = require("../models/User");
const { WEEKDAYS, parseDateStr, daysBetween, serverToday } = require("../utils/dates");
const { isObjectId, isNonNegInt } = require("../utils/validation");
const { resolveDay, serializeDay, toRecords, computeDashboard } = require("../services/attendance");

const MAX_RANGE_DAYS = 100;
const MAX_COUNT = Course.MAX_CLASSES_PER_DAY;

const loadCourses = (userId) => Course.find({ user: userId }).select("code name schedule").sort({ code: 1 }).lean();

/* GET /attendance/:date — the resolved attendance for one day */
const getAttendanceDate = async (req, res) => {
  const date = parseDateStr(req.params.date);
  if (!date) return res.status(400).json({ message: "Invalid date (expected YYYY-MM-DD)" });

  const [courses, stored] = await Promise.all([
    loadCourses(req.user),
    AttendanceDay.findOne({ user: req.user, date }).lean(),
  ]);

  res.json(serializeDay(resolveDay(courses, date, stored)));
};

/* PUT /attendance/:date — create or replace the stored attendance for one day */
const putAttendanceDate = async (req, res) => {
  const date = parseDateStr(req.params.date);
  if (!date) return res.status(400).json({ message: "Invalid date (expected YYYY-MM-DD)" });

  const { isHoliday = false, overrideDay = null, classes = [] } = req.body || {};

  if (typeof isHoliday !== "boolean") {
    return res.status(400).json({ message: "isHoliday must be true or false" });
  }
  if (overrideDay !== null && !WEEKDAYS.includes(overrideDay)) {
    return res.status(400).json({ message: "Invalid timetable override" });
  }
  if (!Array.isArray(classes) || classes.length > 100) {
    return res.status(400).json({ message: "classes must be an array" });
  }

  const courses = await loadCourses(req.user);
  const owned = new Set(courses.map((c) => String(c._id)));
  const counts = new Map();

  for (const entry of classes) {
    const courseId = entry?.course?._id ?? entry?.course;
    if (!isObjectId(courseId) || !owned.has(courseId)) {
      return res.status(400).json({ message: "Unknown course in classes" });
    }
    if (counts.has(courseId)) {
      return res.status(400).json({ message: "Each course may appear only once" });
    }
    const { attended = 0, missed = 0, cancelled = 0 } = entry;
    if (![attended, missed, cancelled].every((n) => isNonNegInt(n, MAX_COUNT))) {
      return res.status(400).json({ message: `Class counts must be whole numbers between 0 and ${MAX_COUNT}` });
    }
    counts.set(courseId, { attended, missed, cancelled });
  }

  // Normalise against the timetable so stored data always matches the schedule.
  const resolved = resolveDay(courses, date, { isHoliday, overrideDay }, counts);

  await AttendanceDay.findOneAndUpdate(
    { user: req.user, date },
    { $set: { isHoliday, overrideDay, records: toRecords(resolved.classes) } },
    { upsert: true, runValidators: true }
  );

  res.json(serializeDay({ ...resolved, recorded: true }));
};

/* DELETE /attendance/:date — reset a day back to the default (all attended) */
const deleteAttendanceDate = async (req, res) => {
  const date = parseDateStr(req.params.date);
  if (!date) return res.status(400).json({ message: "Invalid date (expected YYYY-MM-DD)" });

  await AttendanceDay.deleteOne({ user: req.user, date });
  const courses = await loadCourses(req.user);
  res.json(serializeDay(resolveDay(courses, date, null)));
};

/* GET /attendance?start&end — summaries of stored days, for calendar markers */
const getAttendanceRange = async (req, res) => {
  const start = parseDateStr(req.query.start);
  const end = parseDateStr(req.query.end);

  if (!start || !end || start > end) {
    return res.status(400).json({ message: "Invalid start or end date (expected YYYY-MM-DD)" });
  }
  if (daysBetween(start, end) > MAX_RANGE_DAYS) {
    return res.status(400).json({ message: `Range can be at most ${MAX_RANGE_DAYS} days` });
  }

  const [courses, days] = await Promise.all([
    loadCourses(req.user),
    AttendanceDay.find({ user: req.user, date: { $gte: start, $lte: end } }).sort({ date: 1 }).lean(),
  ]);

  res.json(
    days.map((stored) => {
      const day = resolveDay(courses, stored.date, stored);
      return {
        date: day.date,
        isHoliday: day.isHoliday,
        overrideDay: day.overrideDay,
        missed: day.classes.reduce((sum, c) => sum + c.missed, 0),
        cancelled: day.classes.reduce((sum, c) => sum + c.cancelled, 0),
      };
    })
  );
};

/* GET /attendance/dashboard?today=YYYY-MM-DD — per-course metrics for the semester */
const getDashboardMetrics = async (req, res) => {
  // The client sends its local date so "today" matches the user's timezone.
  const today = parseDateStr(req.query.today) || serverToday();

  const user = await User.findById(req.user).select("semester").lean();
  const semester = user?.semester?.start && user?.semester?.end ? user.semester : null;

  if (!semester) return res.json({ semester: null, today, courses: [] });

  const [courses, days] = await Promise.all([
    loadCourses(req.user),
    AttendanceDay.find({ user: req.user, date: { $gte: semester.start, $lte: semester.end } }).lean(),
  ]);

  res.json({
    semester: { start: semester.start, end: semester.end },
    today,
    courses: computeDashboard(courses, days, semester, today),
  });
};

module.exports = {
  getAttendanceDate,
  putAttendanceDate,
  deleteAttendanceDate,
  getAttendanceRange,
  getDashboardMetrics,
};
