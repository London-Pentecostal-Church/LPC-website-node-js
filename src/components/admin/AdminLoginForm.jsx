import { useState } from "react";
import { useSiteData } from "../../hooks/useSiteData.js";

/** Website administrator sign-in (separate from volunteer accounts). */
export default function AdminLoginForm() {
  const { loginAdmin } = useSiteData();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      await loginAdmin({ username: String(form.get("username") || ""), password: String(form.get("password") || "") });
    } catch (error) {
      setMessage(error.message || "Login failed");
      setSubmitting(false);
    }
  }

  return (
    <form className="admin-form" id="admin-login-form" onSubmit={submit}>
      <label>
        Username
        <input autoComplete="username" name="username" required type="text" />
      </label>
      <label>
        Password
        <input autoComplete="current-password" name="password" required type="password" />
      </label>
      <p className="admin-form__message" data-admin-login-message role="alert">
        {message}
      </p>
      <div className="admin-form__actions">
        <button className="btn btn--gold" disabled={submitting} type="submit">
          {submitting ? "Signing in…" : "Login"}
        </button>
      </div>
    </form>
  );
}
