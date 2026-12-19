import { useCallback, useEffect, useState } from "react";
import { api, getErrorMessage } from "../api/client";
import useAuth from "../auth/useAuth";
import { Alert, EmptyState, PageHeader, Spinner } from "../components/ui";
import SemesterForm from "../components/dashboard/SemesterForm";
import CourseStatCard from "../components/dashboard/CourseStatCard";
import { formatShortDate, todayISO } from "../lib/dates";
import { formatPercent, percentTone } from "../lib/attendance";

function Summary({ courses }) {
  const totals = courses.reduce(
    (acc, c) => ({
      attended: acc.attended + c.attended,
      held: acc.held + c.held,
      missed: acc.missed + c.missed,
      remaining: acc.remaining + c.remaining,
    }),
    { attended: 0, held: 0, missed: 0, remaining: 0 }
  );
  const overall = totals.held === 0 ? null : (totals.attended / totals.held) * 100;

  return (
    <section className="summary-grid" aria-label="Summary">
      <div className="card summary-card">
        <span className="stat-label">Overall attendance</span>
        <span className={`summary-value percent-${percentTone(overall)}`}>{formatPercent(overall)}</span>
      </div>
      <div className="card summary-card">
        <span className="stat-label">Classes attended</span>
        <span className="summary-value">
          {totals.attended}
          <small> / {totals.held}</small>
        </span>
      </div>
      <div className="card summary-card">
        <span className="stat-label">Classes missed</span>
        <span className="summary-value">{totals.missed}</span>
      </div>
      <div className="card summary-card">
        <span className="stat-label">Classes remaining</span>
        <span className="summary-value">{totals.remaining}</span>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [editingSemester, setEditingSemester] = useState(false);

  const load = useCallback(
    () =>
      api.get("/attendance/dashboard", { params: { today: todayISO() } }).then(
        (res) => {
          setData(res.data);
          setError("");
        },
        (err) => setError(getErrorMessage(err, "Could not load your dashboard."))
      ),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const firstName = user?.name?.split(" ")[0];
  const semester = data?.semester;

  return (
    <>
      <PageHeader
        title={firstName ? `Hi, ${firstName}` : "Dashboard"}
        subtitle={
          semester
            ? `Semester: ${formatShortDate(semester.start)} – ${formatShortDate(semester.end)}`
            : "Your attendance at a glance"
        }
        actions={
          semester &&
          !editingSemester && (
            <button className="btn btn-ghost" onClick={() => setEditingSemester(true)}>
              Change semester
            </button>
          )
        }
      />

      <Alert onDismiss={() => setError("")}>{error}</Alert>
      {error && !data && (
        <button
          className="btn btn-primary"
          onClick={() => {
            setError("");
            load();
          }}
        >
          Try again
        </button>
      )}

      {!data && !error && <Spinner label="Loading dashboard…" />}

      {data && (!semester || editingSemester) && (
        <SemesterForm
          initial={semester}
          onCancel={semester ? () => setEditingSemester(false) : undefined}
          onSaved={() => {
            setEditingSemester(false);
            load();
          }}
        />
      )}

      {data && semester && !editingSemester && (
        <>
          {data.courses.length === 0 ? (
            <EmptyState title="No courses yet" action={{ to: "/courses", label: "Add your courses" }}>
              Add your courses and weekly timetable to start tracking attendance.
            </EmptyState>
          ) : (
            <>
              <Summary courses={data.courses} />
              <p className="muted small">
                Days you haven't marked are counted as attended. Use the calendar to record missed or cancelled classes.
              </p>
              <section className="course-grid">
                {data.courses.map((course) => (
                  <CourseStatCard key={course.courseId} course={course} />
                ))}
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
