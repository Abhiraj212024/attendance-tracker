// Core attendance logic.
//
// Storage model (unchanged, backwards compatible): an AttendanceDay holds a list
// of `records`, each `{ course, status, count }`. A course may now appear in
// several records on the same day (e.g. 1 attended + 1 missed) so that days with
// multiple classes of the same course can be partially attended.
//
// Stored records are always interpreted against the *current* timetable by
// `resolveDay`, which is the single source of truth used by the day view, the
// save endpoint and the dashboard. Days without a stored document default to
// "every scheduled class attended".

const { WEEKDAYS, weekdayOf, eachDay } = require("../utils/dates");

const STATUSES = ["attended", "missed", "cancelled"];

const emptyCounts = () => ({ attended: 0, missed: 0, cancelled: 0 });

const scheduledCount = (course, weekday) => {
  const n = Number(course?.schedule?.[weekday]);
  return Number.isInteger(n) && n > 0 ? n : 0;
};

/** Group stored records into Map<courseId, {attended, missed, cancelled}>. */
const groupRecords = (records = []) => {
  const map = new Map();
  for (const r of records) {
    if (!r || !r.course || !STATUSES.includes(r.status)) continue;
    const id = String(r.course._id ?? r.course);
    const count = Number.isInteger(r.count) && r.count > 0 ? r.count : 1;
    if (!map.has(id)) map.set(id, emptyCounts());
    map.get(id)[r.status] += count;
  }
  return map;
};

/**
 * Fit a status breakdown to exactly `total` classes. Missed classes are kept
 * first (most important to the user), then cancelled ones; the remainder is
 * attended.
 */
const fitCounts = (counts, total) => {
  const missed = Math.min(counts?.missed || 0, total);
  const cancelled = Math.min(counts?.cancelled || 0, total - missed);
  return { attended: total - missed - cancelled, missed, cancelled };
};

/** Convert resolved classes back to storage records, omitting zero counts. */
const toRecords = (classes) => {
  const records = [];
  for (const c of classes) {
    for (const status of STATUSES) {
      if (c[status] > 0) records.push({ course: c.courseId, status, count: c[status] });
    }
  }
  return records;
};

/**
 * Resolve the effective attendance of a single day.
 *
 * @param {Array} courses   the user's courses (plain objects or docs)
 * @param {string} date     YYYY-MM-DD
 * @param {object|null} stored  the stored AttendanceDay (or null)
 * @param {Map} [countsOverride]  optional counts to use instead of the stored ones
 */
const resolveDay = (courses, date, stored, countsOverride) => {
  const weekday = weekdayOf(date);
  const overrideDay = WEEKDAYS.includes(stored?.overrideDay) ? stored.overrideDay : null;
  const appliedDay = overrideDay || weekday;
  const isHoliday = !!stored?.isHoliday;

  const counts = countsOverride || groupRecords(stored?.records);
  const classes = [];

  if (!isHoliday) {
    for (const course of courses) {
      const scheduled = scheduledCount(course, appliedDay);
      if (scheduled === 0) continue;
      const id = String(course._id);
      const fitted = counts.has(id) ? fitCounts(counts.get(id), scheduled) : { ...emptyCounts(), attended: scheduled };
      classes.push({
        courseId: id,
        code: course.code,
        name: course.name,
        scheduled,
        ...fitted,
      });
    }
  }

  return {
    date,
    weekday,
    appliedDay,
    overrideDay,
    isHoliday,
    recorded: !!stored,
    classes,
  };
};

/** Public JSON shape for a resolved day. */
const serializeDay = (day) => ({
  date: day.date,
  weekday: day.weekday,
  appliedDay: day.appliedDay,
  overrideDay: day.overrideDay,
  isHoliday: day.isHoliday,
  recorded: day.recorded,
  classes: day.classes.map((c) => ({
    course: { _id: c.courseId, code: c.code, name: c.name },
    scheduled: c.scheduled,
    attended: c.attended,
    missed: c.missed,
    cancelled: c.cancelled,
  })),
});

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Per-course metrics over the semester.
 *
 * - "held" classes are attended + missed classes on or before `today`.
 * - Future days count towards the best-case ("max possible") figure, assuming
 *   every remaining class is attended unless it is already marked missed or
 *   cancelled.
 */
const computeDashboard = (courses, storedDays, semester, today) => {
  const byDate = new Map(storedDays.map((d) => [d.date, d]));

  const metrics = new Map(
    courses.map((c) => [
      String(c._id),
      {
        courseId: String(c._id),
        code: c.code,
        name: c.name,
        attended: 0,
        missed: 0,
        cancelled: 0,
        held: 0,
        remaining: 0,
        maxAttended: 0,
        maxTotal: 0,
      },
    ])
  );

  for (const date of eachDay(semester.start, semester.end)) {
    const day = resolveDay(courses, date, byDate.get(date) || null);
    const isPast = date <= today;

    for (const c of day.classes) {
      const m = metrics.get(c.courseId);
      const held = c.attended + c.missed;

      m.maxTotal += held;
      m.maxAttended += c.attended;

      if (isPast) {
        m.attended += c.attended;
        m.missed += c.missed;
        m.cancelled += c.cancelled;
        m.held += held;
      } else {
        m.remaining += held;
      }
    }
  }

  return [...metrics.values()].map((m) => ({
    ...m,
    // kept for backwards compatibility with older clients
    total: m.held,
    currentPercentage: m.held === 0 ? null : round2((m.attended / m.held) * 100),
    maxPossiblePercentage: m.maxTotal === 0 ? null : round2((m.maxAttended / m.maxTotal) * 100),
  }));
};

module.exports = {
  STATUSES,
  groupRecords,
  fitCounts,
  toRecords,
  resolveDay,
  serializeDay,
  computeDashboard,
};
