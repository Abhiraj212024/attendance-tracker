import { useState } from "react";
import { api, getErrorMessage } from "../../api/client";
import { Alert } from "../ui";

export default function SemesterForm({ initial, onSaved, onCancel }) {
  const [draft, setDraft] = useState({ start: initial?.start || "", end: initial?.end || "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!draft.start || !draft.end) return setError("Please choose both a start and an end date.");
    if (draft.start > draft.end) return setError("The start date must be on or before the end date.");

    setSaving(true);
    try {
      const res = await api.post("/semester", draft);
      onSaved(res.data.semester);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the semester."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card semester-form" onSubmit={handleSubmit}>
      <div>
        <h2 className="card-title">{initial ? "Change semester dates" : "Set up your semester"}</h2>
        <p className="muted">Attendance is calculated between these dates.</p>
      </div>

      <Alert>{error}</Alert>

      <div className="semester-form-fields">
        <label className="field">
          <span>Start date</span>
          <input type="date" value={draft.start} onChange={(e) => setDraft((d) => ({ ...d, start: e.target.value }))} required />
        </label>
        <label className="field">
          <span>End date</span>
          <input
            type="date"
            value={draft.end}
            min={draft.start || undefined}
            onChange={(e) => setDraft((d) => ({ ...d, end: e.target.value }))}
            required
          />
        </label>
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
        <button className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : "Save semester"}
        </button>
      </div>
    </form>
  );
}
