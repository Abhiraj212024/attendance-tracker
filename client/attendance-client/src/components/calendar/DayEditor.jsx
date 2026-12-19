import { WEEKDAYS, capitalize, formatLongDate, todayISO } from "../../lib/dates";
import { Spinner } from "../ui";
import ClassRow from "./ClassRow";

function StatusBadge({ dirty, recorded }) {
  if (dirty) return <span className="badge badge-warn">Unsaved changes</span>;
  if (recorded) return <span className="badge badge-good">Saved</span>;
  return <span className="badge">Not marked</span>;
}

export default function DayEditor({
  day,
  loading,
  saving,
  dirty,
  onOverrideChange,
  onHolidayChange,
  onStatusChange,
  onMarkAll,
  onSave,
  onDiscard,
  onReset,
}) {
  if (loading || !day) {
    return (
      <section className="card day-editor">
        <Spinner label="Loading day…" />
      </section>
    );
  }

  const appliedDay = day.overrideDay || day.weekday;
  const isFuture = day.date > todayISO();
  const busy = saving;

  return (
    <section className="card day-editor" aria-labelledby="day-title">
      <header className="day-editor-header">
        <div>
          <h2 id="day-title">{formatLongDate(day.date)}</h2>
          <p className="muted small">
            {day.isHoliday
              ? "Holiday"
              : day.overrideDay
              ? `Following the ${capitalize(day.overrideDay)} timetable`
              : `${capitalize(day.weekday)} timetable`}
          </p>
        </div>
        <StatusBadge dirty={dirty} recorded={day.recorded} />
      </header>

      <div className="day-controls">
        <label className="switch">
          <input type="checkbox" checked={day.isHoliday} onChange={(e) => onHolidayChange(e.target.checked)} disabled={busy} />
          <span className="switch-track" aria-hidden="true" />
          <span>Holiday / no classes</span>
        </label>

        <label className="field field-inline">
          <span>Timetable</span>
          <select
            value={day.overrideDay || ""}
            onChange={(e) => onOverrideChange(e.target.value || null)}
            disabled={day.isHoliday || busy}
          >
            <option value="">Normal ({capitalize(day.weekday)})</option>
            {WEEKDAYS.map((d) => (
              <option key={d} value={d}>
                Use {capitalize(d)}&apos;s timetable
              </option>
            ))}
          </select>
        </label>
      </div>

      {isFuture && !day.isHoliday && day.classes.length > 0 && (
        <p className="note">This day hasn&apos;t happened yet. Marks here only change your best possible attendance.</p>
      )}

      {day.isHoliday ? (
        <div className="day-empty">
          <strong>Marked as a holiday</strong>
          <span className="muted">No classes on this day count towards your attendance.</span>
        </div>
      ) : day.classes.length === 0 ? (
        <div className="day-empty">
          <strong>No classes</strong>
          <span className="muted">You have no classes on the {capitalize(appliedDay)} timetable.</span>
        </div>
      ) : (
        <div className="class-list">
          {!day.recorded && !dirty && (
            <p className="muted small">Unmarked days count every class as attended. Change anything below and save.</p>
          )}
          {day.classes.map((cls) => (
            <ClassRow
              key={cls.courseId}
              cls={cls}
              disabled={busy}
              onStatusChange={(index, status) => onStatusChange(cls.courseId, index, status)}
              onMarkAll={(status) => onMarkAll(cls.courseId, status)}
            />
          ))}
        </div>
      )}

      <footer className="day-editor-footer">
        {day.recorded && !dirty && (
          <button type="button" className="btn btn-ghost" onClick={onReset} disabled={busy}>
            Reset day
          </button>
        )}
        <div className="spacer" />
        {dirty && (
          <button type="button" className="btn btn-ghost" onClick={onDiscard} disabled={busy}>
            Discard
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={onSave} disabled={!dirty || busy}>
          {saving ? "Saving…" : "Save"}
        </button>
      </footer>
    </section>
  );
}
