import { formatPercent, percentTone } from "../../lib/attendance";

function Stat({ label, value, hint }) {
  return (
    <div className="stat" title={hint}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}

export default function CourseStatCard({ course }) {
  const tone = percentTone(course.currentPercentage);
  const pct = course.currentPercentage ?? 0;

  return (
    <article className="card course-stat-card">
      <header className="course-stat-header">
        <div className="course-stat-title">
          <span className="course-code">{course.code}</span>
          <span className="course-name">{course.name}</span>
        </div>
        <span className={`percent percent-${tone}`}>{formatPercent(course.currentPercentage)}</span>
      </header>

      <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`progress-fill tone-${tone}`} style={{ width: `${Math.min(Math.max(pct, 0), 100)}%` }} />
      </div>

      <div className="stat-grid">
        <Stat label="Attended" value={`${course.attended} / ${course.held}`} hint="Classes attended out of classes held so far" />
        <Stat label="Missed" value={course.missed} />
        <Stat label="Cancelled" value={course.cancelled} />
        <Stat label="Left" value={course.remaining} hint="Classes left this semester" />
      </div>

      <footer className="course-stat-footer">
        <span className="muted">Best possible by semester end</span>
        <strong>{formatPercent(course.maxPossiblePercentage)}</strong>
      </footer>
    </article>
  );
}
