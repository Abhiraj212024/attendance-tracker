// Client-side mirror of the server's attendance rules (server/services/attendance.js).

export const STATUSES = ["attended", "missed", "cancelled"];

export const STATUS_LABELS = { attended: "Attended", missed: "Missed", cancelled: "Cancelled" };

/** Keep missed first, then cancelled, fill the rest with attended. */
export const fitCounts = (counts, total) => {
  const missed = Math.min(counts?.missed || 0, total);
  const cancelled = Math.min(counts?.cancelled || 0, total - missed);
  return { attended: total - missed - cancelled, missed, cancelled };
};

export const countStatuses = (statuses) => {
  const counts = { attended: 0, missed: 0, cancelled: 0 };
  for (const s of statuses) counts[s] += 1;
  return counts;
};

export const expandCounts = (counts) => [
  ...Array(counts.attended || 0).fill("attended"),
  ...Array(counts.missed || 0).fill("missed"),
  ...Array(counts.cancelled || 0).fill("cancelled"),
];

/** Server day → editable state with one status per individual class. */
export const toEditableDay = (day) => ({
  date: day.date,
  weekday: day.weekday,
  overrideDay: day.overrideDay,
  isHoliday: day.isHoliday,
  recorded: day.recorded,
  classes: day.classes.map((c) => ({
    courseId: c.course._id,
    code: c.course.code,
    name: c.course.name,
    statuses: expandCounts(c),
  })),
});

/**
 * Classes for a timetable day built from the course list, carrying over any
 * statuses already chosen for the same course.
 */
export const buildClasses = (courses, appliedDay, previous = []) => {
  const prevById = new Map(previous.map((c) => [c.courseId, c.statuses]));
  return courses
    .filter((course) => (course.schedule?.[appliedDay] || 0) > 0)
    .map((course) => {
      const total = course.schedule[appliedDay];
      const prev = prevById.get(course._id);
      const statuses = prev
        ? prev.length === total
          ? prev
          : expandCounts(fitCounts(countStatuses(prev), total))
        : Array(total).fill("attended");
      return { courseId: course._id, code: course.code, name: course.name, statuses };
    });
};

export const toPayload = (day) => ({
  isHoliday: day.isHoliday,
  overrideDay: day.overrideDay,
  classes: day.isHoliday ? [] : day.classes.map((c) => ({ course: c.courseId, ...countStatuses(c.statuses) })),
});

export const percentTone = (pct) => {
  if (pct === null || pct === undefined) return "neutral";
  if (pct >= 75) return "good";
  if (pct >= 60) return "warn";
  return "bad";
};

export const formatPercent = (pct) => {
  if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return "—";
  const rounded = Math.round(Number(pct) * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
};
