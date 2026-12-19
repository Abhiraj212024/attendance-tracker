import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../auth/useAuth";
import AuthLayout from "../components/AuthLayout";
import { Alert } from "../components/ui";
import { getErrorMessage } from "../api/client";

const MIN_PASSWORD = 8;

export default function Register() {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
    } catch (err) {
      setError(getErrorMessage(err, "Could not create your account. Please try again."));
      setSubmitting(false);
      return;
    }

    try {
      await login(form.email.trim(), form.password);
    } catch {
      navigate("/login", { replace: true, state: { notice: "Account created. Please log in." } });
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Track attendance for every course in one place."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      <form className="form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>

        <label className="field">
          <span>Name</span>
          <input type="text" autoComplete="name" maxLength={80} value={form.name} onChange={update("name")} required autoFocus />
        </label>

        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="email" value={form.email} onChange={update("email")} required />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            maxLength={72}
            value={form.password}
            onChange={update("password")}
            required
          />
          <small className="field-hint">At least {MIN_PASSWORD} characters.</small>
        </label>

        <label className="field">
          <span>Confirm password</span>
          <input
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={update("confirm")}
            required
          />
        </label>

        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
