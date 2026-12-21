import { useLocation } from "react-router";
import VolunteerPlanner from "../components/volunteers/VolunteerPlanner.jsx";

/**
 * Weekly planner (also used at /lpcadmin/volunteers, and at /lpcadmin/users
 * with `usersPage`). It remounts on every navigation so links such as
 * #/volunteers?view=choir reopen the requested view.
 */
export default function VolunteersPage({ usersPage = false }) {
  const location = useLocation();
  return (
    <section className="section vs-section">
      <VolunteerPlanner key={location.key} usersPage={usersPage} />
    </section>
  );
}
