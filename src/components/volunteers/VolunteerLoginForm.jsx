import { useState } from "react";

/** Team sign-in form. `onSignIn({ username, password })` throws on failure. */
export default function VolunteerLoginForm({ onSignIn }) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onSignIn(Object.fromEntries(new FormData(event.currentTarget)));
    } catch (caught) {
      setError(caught.message || "Unable to sign in.");
      setSubmitting(false);
    }
  }

  return (
    <form id="vs-login" onSubmit={submit}>
      <label className="vs-field">
        Email address or existing username
        <input autoComplete="username" name="username" required type="text" />
      </label>
      <label className="vs-field">
        Password
        <input autoComplete="current-password" name="password" required type="password" />
      </label>
      <button className="vs-btn" disabled={submitting} type="submit">
        {submitting ? "Signing in…" : "Sign in"}
      </button>
      <p className="vs-error" role="alert">
        {error}
      </p>
    </form>
  );
}
