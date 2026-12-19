import { useState } from "react";
import { WEEKDAYS, capitalize } from "../../lib/dates";
import { Alert } from "../ui";

const MAX_PER_DAY = 12;

const emptyCourse = () => ({
  code: "",
  name: "",
  schedule: Object.fromEntries(WEEKDAYS.map((d) => [d, 0])),
});

export default function CourseForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => {
    const base = emptyCourse();
    if (!initial) return base;
    return {
      code: initial.code,
      name: initial.name,
      schedule: Object.fromEntries(WEEKDAYS.map((d) => [d, initial.schedule?.[d] ?? 0])),
    };
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const setDay = (day, value) => {
    const n = Math.max(0, Math.min(MAX_PER_DAY, Number.isFinite(value) ? Math.trunc(value) : 0));
    setForm((f) => ({ ...f, schedule: { ...f.schedule, [day]: n } }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.code.trim() || !form.name.trim()) return setError("Please enter a course code and name.");
    if (WEEKDAYS.every((d) => form.schedule[d] === 0)) {
      return setError("Add at least one class to the weekly timetable.");
    }

    setSaving(true);
    const message = await onSubmit({ ...form, code: form.code.trim(), name: form.name.trim() });
    setSaving(false);
    if (message) setError(message);
    else if (!initial) setForm(emptyCourse());
  };

  const weeklyTotal = WEEKDAYS.reduce((sum, d) => sum + form.schedule[d], 0);

  return (
    <form className="card course-form" onSubmit={handleSubmit}>
      <h2 className="card-title">{initial ? `Edit ${initial.code}` : "Add a course"}</h2>

      <Alert>{error}</Alert>

      <div className="course-form-row">
        <label className="field">
          <span>Course code</span>
          <input
            type="text"
            placeholder="e.g. CS2030"
            maxLength={20}
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
            required
          />
        </label>
        <label className="field">
          <span>Course name</span>
          <input
            type="text"
            placeholder="e.g. Programming Methodology II"
            maxLength={100}
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
        </label>
      </div>

      <fieldset className="schedule-editor">
        <legend>
          Classes per day <span className="muted">({weeklyTotal} per week)</span>
        </legend>
        <div className="schedule-editor-grid">
          {WEEKDAYS.map((day) => (
            <div key={day} className={`stepper${form.schedule[day] > 0 ? " stepper-active" : ""}`}>
              <span className="stepper-label">{capitalize(day).slice(0, 3)}</span>
              <div className="stepper-controls">
                <button
                  type="button"
                  onClick={() => setDay(day, form.schedule[day] - 1)}
                  disabled={form.schedule[day] === 0}
                  aria-label={`Fewer classes on ${day}`}
                >
                  −
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_PER_DAY}
                  value={form.schedule[day]}
                  onChange={(e) => setDay(day, Number(e.target.value))}
                  aria-label={`Classes on ${day}`}
                />
                <button
                  type="button"
                  onClick={() => setDay(day, form.schedule[day] + 1)}
                  disabled={form.schedule[day] === MAX_PER_DAY}
                  aria-label={`More classes on ${day}`}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
        <button className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : initial ? "Save changes" : "Add course"}
        </button>
      </div>
    </form>
  );
}
