import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { pastorInitials } from "../../lib/pastors.js";

/**
 * How many people to put in each row, from the sizes that fit: the largest
 * that leaves the last row at most one short, else the fullest last row.
 */
export function balancedRow(count, sizes) {
  const largest = Math.max(...sizes);
  if (count <= largest) return Math.max(1, count);
  const missing = (size) => (size - (count % size)) % size;
  const choices = [...sizes].sort((a, b) => b - a);
  return choices.find((size) => missing(size) <= 1) || choices.sort((a, b) => missing(a) - missing(b))[0];
}

/** Moves the senior pastor to the middle of the first row. */
export function centreFirst([first, ...others], row) {
  if (!first) return [];
  const middle = Math.floor((Math.min(row, others.length + 1) - 1) / 2);
  return [...others.slice(0, middle), first, ...others.slice(middle)];
}

function Portrait({ person, lead, index, linked }) {
  const content = (
    <>
      <span className="pastor-face__ring">
        <span className="pastor-face__photo">
          {person.image ? <img alt="" src={person.image} /> : <b aria-hidden="true">{pastorInitials(person.name)}</b>}
        </span>
      </span>
      <strong>{person.name}</strong>
      {person.role && <small>{person.role}</small>}
    </>
  );
  return (
    <li className={`pastor-face${lead ? " pastor-face--lead" : ""}`} data-pastor={person.id || person.name} style={{ "--index": index }}>
      {linked && person.id ? <Link to={`/pastors/${encodeURIComponent(person.id)}`}>{content}</Link> : <span>{content}</span>}
    </li>
  );
}

/**
 * Round portraits of everyone on the saved pastors list, in balanced rows for
 * any number of people. Adding, removing or changing a pastor in the admin
 * changes it too. `linked` opens each person's profile.
 */
export default function PastorCollage({ linked = false }) {
  const { pastors } = useSiteData();
  const row = balancedRow(pastors.length, [3, 4, 5, 6]);
  // On tablets and phones the senior pastor has the first row to themselves.
  const rest = pastors.length - 1;
  return (
    <ul
      aria-label="Our pastors and ministers"
      className="pastor-faces"
      style={{ "--row": row, "--row-tablet": balancedRow(rest, [3, 4]), "--row-phone": balancedRow(rest, [2, 3]) }}
    >
      {centreFirst(pastors, row).map((person, index) => (
        <Portrait index={index} key={person.id || person.name} lead={person === pastors[0]} linked={linked} person={person} />
      ))}
    </ul>
  );
}
