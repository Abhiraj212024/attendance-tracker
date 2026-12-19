// Helpers for "YYYY-MM-DD" date strings in the user's local timezone.

export const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const JS_WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const pad = (n) => String(n).padStart(2, "0");

/** Local Date → "YYYY-MM-DD" */
export const toISODate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "YYYY-MM-DD" → local Date at midnight */
export const fromISODate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const todayISO = () => toISODate(new Date());

export const addDaysISO = (iso, n) => {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

export const weekdayOf = (iso) => JS_WEEKDAYS[fromISODate(iso).getDay()];

export const clampISO = (iso, min, max) => (iso < min ? min : iso > max ? max : iso);

export const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const formatLongDate = (iso) =>
  fromISODate(iso).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const formatShortDate = (iso) =>
  fromISODate(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
