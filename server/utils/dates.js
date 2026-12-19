// Date helpers that work purely on "YYYY-MM-DD" strings.
//
// All arithmetic is done in UTC so the result never depends on the timezone
// the server happens to run in (a local-midnight Date converted with
// toISOString() shifts to the previous day east of UTC).

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const toUTC = (dateStr) => new Date(`${dateStr}T00:00:00Z`);

const fromUTC = (date) => date.toISOString().slice(0, 10);

/** Returns the string if it is a real calendar date (rejects 2025-02-30), else null. */
const parseDateStr = (value) => {
  if (typeof value !== "string" || !DATE_RE.test(value)) return null;
  const d = toUTC(value);
  if (Number.isNaN(d.getTime()) || fromUTC(d) !== value) return null;
  return value;
};

const addDays = (dateStr, n) => fromUTC(new Date(toUTC(dateStr).getTime() + n * DAY_MS));

const daysBetween = (start, end) =>
  Math.round((toUTC(end).getTime() - toUTC(start).getTime()) / DAY_MS);

const weekdayOf = (dateStr) => WEEKDAYS[toUTC(dateStr).getUTCDay()];

function* eachDay(start, end) {
  for (let cur = start; cur <= end; cur = addDays(cur, 1)) yield cur;
}

/** Today's date in the server's local timezone. */
const serverToday = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

module.exports = {
  WEEKDAYS,
  parseDateStr,
  addDays,
  daysBetween,
  weekdayOf,
  eachDay,
  serverToday,
};
