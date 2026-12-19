import { WEEKDAYS, capitalize } from "../../lib/dates";

export default function CourseCard({ course, onEdit, onDelete, isEditing, deleting }) {
  const weekly = WEEKDAYS.reduce((sum, d) => sum + (course.schedule?.[d] || 0), 0);

  return (
    <article className={`card course-card${isEditing ? " is-editing" : ""}`}>
      <header>
        <span className="course-code">{course.code}</span>
        <span className="course-name">{course.name}</span>
      </header>

      <div className="week-chips" aria-label="Weekly timetable">
        {WEEKDAYS.map((day) => {
          const n = course.schedule?.[day] || 0;
          return (
            <span key={day} className={`week-chip${n > 0 ? " on" : ""}`} title={`${capitalize(day)}: ${n}`}>
              <span>{capitalize(day).slice(0, 1)}</span>
              <b>{n || "·"}</b>
            </span>
          );
        })}
      </div>

      <footer className="course-card-footer">
        <span className="muted small">
          {weekly} class{weekly === 1 ? "" : "es"} / week
        </span>
        <div className="btn-row">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(course)}>
            Edit
          </button>
          <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(course)} disabled={deleting}>
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </footer>
    </article>
  );
}
