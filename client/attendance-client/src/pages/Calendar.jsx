import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBlocker } from "react-router-dom";
import { api, getErrorMessage } from "../api/client";
import { Alert, EmptyState, PageHeader, Spinner } from "../components/ui";
import CalendarPanel from "../components/calendar/CalendarPanel";
import DayEditor from "../components/calendar/DayEditor";
import { buildClasses, toEditableDay, toPayload } from "../lib/attendance";
import { addDaysISO, clampISO, fromISODate, toISODate, todayISO } from "../lib/dates";
import "../styles/calendar.css";

const monthStartOf = (iso) => {
  const d = fromISODate(iso);
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

const snapshot = (day) =>
  day &&
  JSON.stringify({
    isHoliday: day.isHoliday,
    overrideDay: day.overrideDay,
    classes: day.classes.map((c) => [c.courseId, c.statuses]),
  });

const UNSAVED_PROMPT = "You have unsaved changes for this day. Discard them?";

export default function CalendarPage() {
  const [semester, setSemester] = useState(undefined); // undefined = loading, null = not set
  const [courses, setCourses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [activeStart, setActiveStart] = useState(null);
  const [markers, setMarkers] = useState({});
  const [day, setDay] = useState(null);
  const [original, setOriginal] = useState(null);
  const [loadingDay, setLoadingDay] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Statuses chosen per course while editing this day, so switching the timetable
  // override or holiday flag back and forth never loses marks.
  const remembered = useRef(new Map());
  const dayRequest = useRef(0);
  const markerRequest = useRef(0);

  const dirty = useMemo(() => !!day && !!original && snapshot(day) !== snapshot(original), [day, original]);

  /* ---------- initial load ---------- */
  useEffect(() => {
    Promise.all([api.get("/semester"), api.get("/courses")])
      .then(([semRes, courseRes]) => {
        const sem = semRes.data.semester;
        setCourses(courseRes.data);
        setSemester(sem);
        if (sem) {
          const initial = clampISO(todayISO(), sem.start, sem.end);
          setSelected(initial);
          setActiveStart(monthStartOf(initial));
        }
      })
      .catch((err) => {
        setError(getErrorMessage(err, "Could not load your semester."));
        setSemester(null);
      });
  }, []);

  /* ---------- day data ---------- */
  const resetMemory = (classes) => {
    remembered.current = new Map(classes.map((c) => [c.courseId, c.statuses]));
  };

  const remember = (classes) => classes.forEach((c) => remembered.current.set(c.courseId, c.statuses));

  const recall = () => [...remembered.current].map(([courseId, statuses]) => ({ courseId, statuses }));

  const applyServerDay = useCallback((data) => {
    const editable = toEditableDay(data);
    remembered.current = new Map(editable.classes.map((c) => [c.courseId, c.statuses]));
    setDay(editable);
    setOriginal(editable);
  }, []);

  useEffect(() => {
    if (!selected) return;
    const id = ++dayRequest.current;
    setLoadingDay(true);
    setError("");

    api
      .get(`/attendance/${selected}`)
      .then((res) => {
        if (id === dayRequest.current) applyServerDay(res.data);
      })
      .catch((err) => {
        if (id === dayRequest.current) setError(getErrorMessage(err, "Could not load this day."));
      })
      .finally(() => {
        if (id === dayRequest.current) setLoadingDay(false);
      });
  }, [selected, applyServerDay]);

  /* ---------- calendar markers for the visible month (incl. neighbouring days) ---------- */
  const loadMarkers = useCallback(async () => {
    if (!activeStart) return;
    const id = ++markerRequest.current;
    const monthStart = toISODate(activeStart);
    const monthEnd = toISODate(new Date(activeStart.getFullYear(), activeStart.getMonth() + 1, 0));
    try {
      const res = await api.get("/attendance", {
        params: { start: addDaysISO(monthStart, -7), end: addDaysISO(monthEnd, 14) },
      });
      if (id === markerRequest.current) setMarkers(Object.fromEntries(res.data.map((d) => [d.date, d])));
    } catch {
      // Markers are decorative; ignore failures.
    }
  }, [activeStart]);

  useEffect(() => {
    loadMarkers();
  }, [loadMarkers]);

  /* ---------- unsaved-changes protection ---------- */
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(UNSAVED_PROMPT)) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  /* ---------- handlers ---------- */
  const selectDate = (iso) => {
    if (iso === selected) return;
    if (dirty && !window.confirm(UNSAVED_PROMPT)) return;
    setSelected(iso);
    const monthStart = monthStartOf(iso);
    if (!activeStart || monthStart.getTime() !== activeStart.getTime()) setActiveStart(monthStart);
  };

  const changeOverride = (overrideDay) => {
    remember(day.classes);
    setDay((d) => ({ ...d, overrideDay, classes: buildClasses(courses, overrideDay || d.weekday, recall()) }));
  };

  const changeHoliday = (isHoliday) => {
    remember(day.classes);
    setDay((d) =>
      isHoliday
        ? { ...d, isHoliday: true, classes: [] }
        : { ...d, isHoliday: false, classes: buildClasses(courses, d.overrideDay || d.weekday, recall()) }
    );
  };

  const changeStatus = (courseId, index, status) => {
    setDay((d) => ({
      ...d,
      classes: d.classes.map((c) =>
        c.courseId === courseId ? { ...c, statuses: c.statuses.map((s, i) => (i === index ? status : s)) } : c
      ),
    }));
  };

  const markAll = (courseId, status) => {
    setDay((d) => ({
      ...d,
      classes: d.classes.map((c) => (c.courseId === courseId ? { ...c, statuses: c.statuses.map(() => status) } : c)),
    }));
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await api.put(`/attendance/${day.date}`, toPayload(day));
      applyServerDay(res.data);
      loadMarkers();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save this day."));
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!window.confirm("Reset this day? All classes will count as attended again.")) return;
    setSaving(true);
    setError("");
    try {
      const res = await api.delete(`/attendance/${day.date}`);
      applyServerDay(res.data);
      loadMarkers();
    } catch (err) {
      setError(getErrorMessage(err, "Could not reset this day."));
    } finally {
      setSaving(false);
    }
  };

  /* ---------- render ---------- */
  const header = <PageHeader title="Calendar" subtitle="Pick a day to mark missed or cancelled classes." />;

  if (semester === undefined) {
    return (
      <>
        {header}
        <Spinner label="Loading calendar…" />
      </>
    );
  }

  if (!semester) {
    return (
      <>
        {header}
        <Alert>{error}</Alert>
        {!error && (
          <EmptyState title="Set your semester first" action={{ to: "/", label: "Go to dashboard" }}>
            The calendar covers your semester dates. Set them on the dashboard.
          </EmptyState>
        )}
      </>
    );
  }

  if (courses.length === 0) {
    return (
      <>
        {header}
        <EmptyState title="Add your courses first" action={{ to: "/courses", label: "Add courses" }}>
          Once you've added courses and their weekly timetable, you can mark attendance here.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      {header}
      <Alert onDismiss={() => setError("")}>{error}</Alert>
      <div className="calendar-layout">
        <CalendarPanel
          selected={selected}
          semester={semester}
          activeStart={activeStart}
          markers={markers}
          onSelect={selectDate}
          onActiveStartChange={setActiveStart}
        />
        <DayEditor
          day={day}
          loading={loadingDay}
          saving={saving}
          dirty={dirty}
          onOverrideChange={changeOverride}
          onHolidayChange={changeHoliday}
          onStatusChange={changeStatus}
          onMarkAll={markAll}
          onSave={save}
          onDiscard={() => {
            resetMemory(original.classes);
            setDay(original);
          }}
          onReset={reset}
        />
      </div>
    </>
  );
}
