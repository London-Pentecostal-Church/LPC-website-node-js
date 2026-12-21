import { useState } from "react";
import { useSiteData } from "../../hooks/useSiteData.js";

/** Signs out of both the website admin and the weekly planner, then reloads. */
export default function SignOutButton() {
  const { logoutAdmin } = useSiteData();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function signOut() {
    setSubmitting(true);
    setMessage("");
    try {
      await logoutAdmin();
    } catch (error) {
      setMessage(error.message || "Unable to sign out.");
      setSubmitting(false);
    }
  }

  return (
    <>
      <button className="btn btn--outline" disabled={submitting} onClick={signOut} type="button">
        {submitting ? "Signing out…" : "Sign out"}
      </button>
      {message && (
        <p data-sign-out-error role="alert">
          {message}
        </p>
      )}
    </>
  );
}
