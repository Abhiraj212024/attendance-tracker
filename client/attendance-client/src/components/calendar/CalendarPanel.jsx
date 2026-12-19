import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { fromISODate, toISODate } from "../../lib/dates";

const markerFor = (info) => {
  if (!info) return null;
  if (info.isHoliday) return "holiday";
  if (info.missed > 0) return "missed";
  if (info.cancelled > 0) return "cancelled";
  return "recorded";
};

export default function CalendarPanel({ selected, semester, activeStart, markers, onSelect, onActiveStartChange }) {
  return (
    <section className="card calendar-card" aria-label="Calendar">
      <Calendar
        value={fromISODate(selected)}
        activeStartDate={activeStart}
        onClickDay={(date) => onSelect(toISODate(date))}
        onActiveStartDateChange={({ activeStartDate }) => {
          if (activeStartDate) onActiveStartChange(activeStartDate);
        }}
        minDate={fromISODate(semester.start)}
        maxDate={fromISODate(semester.end)}
        minDetail="year"
        prev2Label={null}
        next2Label={null}
        tileContent={({ date, view }) => {
          if (view !== "month") return null;
          const kind = markerFor(markers[toISODate(date)]);
          return kind ? <span className={`tile-dot dot-${kind}`} aria-hidden="true" /> : null;
        }}
      />

      <ul className="legend">
        <li>
          <span className="tile-dot dot-recorded" /> Saved
        </li>
        <li>
          <span className="tile-dot dot-missed" /> Missed a class
        </li>
        <li>
          <span className="tile-dot dot-cancelled" /> Cancellation
        </li>
        <li>
          <span className="tile-dot dot-holiday" /> Holiday
        </li>
      </ul>
    </section>
  );
}
