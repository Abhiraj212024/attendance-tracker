import { STATUSES, STATUS_LABELS, countStatuses } from "../../lib/attendance";

function StatusPicker({ value, onChange, label, disabled }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          className={`segment segment-${s}${value === s ? " selected" : ""}`}
          onClick={() => onChange(s)}
          disabled={disabled}
        >
          {STATUS_LABELS[s]}
        </button>
      ))}
    </div>
  );
}

export default function ClassRow({ cls, onStatusChange, onMarkAll, disabled }) {
  const total = cls.statuses.length;
  const counts = countStatuses(cls.statuses);
  const title = `${cls.code} – ${cls.name}`;

  if (total === 1) {
    return (
      <div className="class-row">
        <div className="class-row-title">
          <span className="course-code">{cls.code}</span>
          <span className="course-name">{cls.name}</span>
        </div>
        <StatusPicker value={cls.statuses[0]} onChange={(s) => onStatusChange(0, s)} label={title} disabled={disabled} />
      </div>
    );
  }

  const summary = STATUSES.filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${STATUS_LABELS[s].toLowerCase()}`)
    .join(" · ");

  return (
    <div className="class-row class-row-multi">
      <div className="class-row-header">
        <div className="class-row-title">
          <span className="course-code">{cls.code}</span>
          <span className="course-name">{cls.name}</span>
        </div>
        <span className="class-row-summary">
          {total} classes · {summary}
        </span>
      </div>

      <ul className="class-instances">
        {cls.statuses.map((status, i) => (
          <li key={i}>
            <span className="class-instance-label">Class {i + 1}</span>
            <StatusPicker
              value={status}
              onChange={(s) => onStatusChange(i, s)}
              label={`${title}, class ${i + 1}`}
              disabled={disabled}
            />
          </li>
        ))}
      </ul>

      <div className="mark-all">
        <span className="muted small">Mark all:</span>
        {STATUSES.map((s) => (
          <button key={s} type="button" className="btn btn-link btn-sm" onClick={() => onMarkAll(s)} disabled={disabled}>
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>
    </div>
  );
}
