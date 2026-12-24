import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { pastorInitials } from "../../lib/pastors.js";

/** How far each column drops, as a share of a card's height. Repeats every four columns. */
const DROPS = ["0%", "26%", "7%", "20%"];

/**
 * Places for everyone after the senior pastor, who has the first column alone.
 * Columns fill from the top with two cards each, or more once there are over
 * ten people, so the wall never grows wider than six columns.
 */
export function collageLayout(others) {
  const rows = Math.max(Math.min(others, 2), Math.ceil(others / 5));
  const places = Array.from({ length: others }, (_, index) => {
    const column = Math.floor(index / rows);
    return { column: column + 2, row: (index % rows) + 1, drop: DROPS[column % DROPS.length] };
  });
  return { columns: 1 + Math.ceil(others / (rows || 1)), rows: rows || 1, places };
}

function PastorCard({ person, place, linked }) {
  const photo = person.image ? (
    <img alt={person.name} src={person.image} />
  ) : (
    <b aria-label={person.name} role="img">{pastorInitials(person.name)}</b>
  );
  return (
    <li
      className={`pastor-tile${place ? "" : " pastor-tile--lead"}`}
      data-pastor={person.id || person.name}
      style={place && { gridColumn: place.column, gridRow: place.row, "--drop": place.drop }}
    >
      {linked && person.id ? <Link to={`/pastors/${encodeURIComponent(person.id)}`}>{photo}</Link> : <span>{photo}</span>}
    </li>
  );
}

/**
 * A staggered wall of portrait cards for everyone on the saved pastors list.
 * Adding, removing or changing a pastor in the admin changes it too. `linked`
 * opens each person's profile.
 */
export default function PastorCollage({ linked = false }) {
  const { pastors } = useSiteData();
  const [senior, ...others] = pastors;
  const { columns, rows, places } = collageLayout(others.length);
  return (
    <ul aria-label="Our pastors and ministers" className="pastor-wall" style={{ "--columns": columns, "--rows": rows }}>
      {senior && <PastorCard linked={linked} person={senior} />}
      {others.map((person, index) => (
        <PastorCard key={person.id || person.name} linked={linked} person={person} place={places[index]} />
      ))}
    </ul>
  );
}
