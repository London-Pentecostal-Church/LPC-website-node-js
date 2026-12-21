import { useState } from "react";

/**
 * Password set/reset form opened from an emailed account link.
 * `onComplete({ password, confirmation })` throws on failure.
 */
export default function AccountLinkForm({ verification, onComplete }) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onComplete(Object.fromEntries(new FormData(event.currentTarget)));
    } catch (caught) {
      setError(caught.message || "Unable to update your password.");
      setSubmitting(false);
    }
  }

  return (
    <form id="vs-account-link" onSubmit={submit}>
      <label className="vs-field">
        New password
        <input
          autoComplete="new-password"
          maxLength={200}
          minLength={12}
          name="password"
          required
          type="password"
        />
      </label>
      <label className="vs-field">
        Confirm password
        <input
          autoComplete="new-password"
          maxLength={200}
          minLength={12}
          name="confirmation"
          required
          type="password"
        />
      </label>
      <p className="vs-help">
        Use at least 12 characters. A few words together are easier to remember.
      </p>
      <button className="vs-btn" disabled={submitting} type="submit">
        {submitting
          ? "Saving…"
          : verification
            ? "Confirm email & continue"
            : "Save new password"}
      </button>
      <p className="vs-error" role="alert">
        {error}
      </p>
    </form>
  );
}
