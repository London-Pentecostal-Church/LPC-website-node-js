import { useEffect, useState } from "react";
import { useSiteData } from "../../hooks/useSiteData.js";
import { landing } from "../../lib/teamAuth.js";
import { fetchTeamSession } from "../../services/api.js";

/**
 * "← Back to …" link for signed-in team members and admins. The destination
 * comes from lib/teamAuth.js so it matches the weekly planner exactly.
 */
export default function ReturnNavigation() {
  const { isAdmin } = useSiteData();
  const [actor, setActor] = useState(isAdmin ? { admin: true } : null);

  useEffect(() => {
    let active = true;
    fetchTeamSession()
      .then((session) => {
        if (active && session) setActor(session.actor);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Visitors who are not signed in have nowhere to return to.
  if (!actor) return null;
  const home = landing(actor);
  return (
    <div className="container route-return">
      <nav className="landing-navigation" aria-label="Return navigation">
        <a href={home.href}>← {home.label}</a>
        <a href="#/home">Website home</a>
      </nav>
    </div>
  );
}
