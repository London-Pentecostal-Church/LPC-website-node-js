import { useState } from "react";
import { useTeamSession } from "../../context/teamSessionContext.js";
import { teamMenu } from "../../lib/planner/model.js";
import { signOut } from "../../lib/teamAuth.js";

/**
 * Strip above the website for signed-in people only. The website admin sees
 * the admin links; a team member sees the planner pages their roles allow.
 * Visitors see nothing.
 */
export default function TeamMenu() {
  const { actor } = useTeamSession();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (!actor) return null;

  async function leave() {
    setBusy(true);
    setMessage("");
    try {
      await signOut();
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <div className="team-bar">
      <nav aria-label={actor.admin ? "Admin menu" : "Team menu"} className="container team-bar__inner">
        <span className="team-bar__who">
          Signed in as <strong>{actor.name || "administrator"}</strong>
        </span>
        <span className="team-bar__links">
          {teamMenu(actor).map(({ href, label }) => (
            <a href={href} key={href}>
              {label}
            </a>
          ))}
          <button disabled={busy} onClick={leave} type="button">
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </span>
      </nav>
      {message && <p className="container" role="alert">{message}</p>}
    </div>
  );
}
