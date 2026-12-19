const Course = require("../models/Course");
const AttendanceDay = require("../models/AttendanceDay");
const { WEEKDAYS } = require("../utils/dates");
const { isObjectId, isNonNegInt } = require("../utils/validation");

const MAX_COURSES = 50;
const MAX_PER_DAY = Course.MAX_CLASSES_PER_DAY;

/** Validates the request body; returns { error } or { value }. `partial` allows omitted fields. */
const parseCourseInput = (body, { partial = false } = {}) => {
  const { code, name, schedule } = body || {};
  const value = {};

  if (code !== undefined || !partial) {
    const c = typeof code === "string" ? code.trim() : "";
    if (!c) return { error: "Course code is required" };
    if (c.length > 20) return { error: "Course code must be at most 20 characters" };
    value.code = c;
  }

  if (name !== undefined || !partial) {
    const n = typeof name === "string" ? name.trim() : "";
    if (!n) return { error: "Course name is required" };
    if (n.length > 100) return { error: "Course name must be at most 100 characters" };
    value.name = n;
  }

  if (schedule !== undefined || !partial) {
    if (!schedule || typeof schedule !== "object" || Array.isArray(schedule)) {
      return { error: "Weekly schedule is required" };
    }
    const clean = {};
    for (const day of WEEKDAYS) {
      const raw = schedule[day] ?? 0;
      const n = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
      if (!isNonNegInt(n, MAX_PER_DAY)) {
        return { error: `Classes per day must be a whole number between 0 and ${MAX_PER_DAY}` };
      }
      clean[day] = n;
    }
    if (Object.values(clean).every((n) => n === 0)) {
      return { error: "Add at least one class to the weekly schedule" };
    }
    value.schedule = clean;
  }

  return { value };
};

const getCourses = async (req, res) => {
  const courses = await Course.find({ user: req.user }).sort({ code: 1 }).lean();
  res.json(courses);
};

const createCourse = async (req, res) => {
  const { error, value } = parseCourseInput(req.body);
  if (error) return res.status(400).json({ message: error });

  const count = await Course.countDocuments({ user: req.user });
  if (count >= MAX_COURSES) {
    return res.status(400).json({ message: `You can add at most ${MAX_COURSES} courses` });
  }

  const course = await Course.create({ user: req.user, ...value });
  res.status(201).json(course);
};

const editCourse = async (req, res) => {
  const { id } = req.params;
  if (!isObjectId(id)) return res.status(404).json({ message: "Course not found" });

  const { error, value } = parseCourseInput(req.body, { partial: true });
  if (error) return res.status(400).json({ message: error });
  if (Object.keys(value).length === 0) {
    return res.status(400).json({ message: "Nothing to update" });
  }

  const course = await Course.findOneAndUpdate(
    { _id: id, user: req.user },
    { $set: value },
    { new: true, runValidators: true }
  );
  if (!course) return res.status(404).json({ message: "Course not found" });

  // No attendance rebuild needed: stored days are always interpreted against
  // the current schedule (see services/attendance.js).
  res.json(course);
};

const deleteCourse = async (req, res) => {
  const { id } = req.params;
  if (!isObjectId(id)) return res.status(404).json({ message: "Course not found" });

  const result = await Course.deleteOne({ _id: id, user: req.user });
  if (result.deletedCount === 0) return res.status(404).json({ message: "Course not found" });

  await AttendanceDay.updateMany({ user: req.user }, { $pull: { records: { course: id } } });
  res.sendStatus(204);
};

module.exports = { getCourses, createCourse, editCourse, deleteCourse };
