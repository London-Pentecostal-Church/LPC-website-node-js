// Figures behind the participation report. The server returns one row per
// person and role; these helpers combine and rank them for the chart.

const SUMMED = ["past", "upcoming", "confirmed", "draft", "reserve", "eligible", "unknown"];

/** Combines a person's roles, comparing them with the opportunities their role mix would expect. */
function combineRoles(rows) {
  const people = new Map();
  for (const row of rows) {
    const key = row.memberId || row.name;
    const person = people.get(key) || {
      name: row.name,
      memberId: key,
      ...Object.fromEntries(SUMMED.map((field) => [field, 0])),
      expected: 0,
      last: "",
      next: "",
    };
    for (const field of SUMMED) person[field] += Number(row[field]) || 0;
    person.expected += (Number(row.average) || 0) * row.eligible;
    if (row.last && row.last > person.last) person.last = row.last;
    if (row.next && (!person.next || row.next < person.next)) person.next = row.next;
    people.set(key, person);
  }
  return [...people.values()].map((person) => ({
    ...person,
    rate: person.confirmed / person.eligible,
    suggestion:
      person.confirmed === 0
        ? "No confirmed opportunities"
        : person.confirmed + 0.0001 < person.expected
          ? "Consider next"
          : "In line with rotation",
  }));
}

/** Everyone eligible for the role, or for any role when `role` is empty. */
export function participationCohort(report, role = "") {
  const rows = report.participation.filter((r) => (!role || r.role === role) && r.eligible > 0);
  return role ? rows : combineRoles(rows);
}

export const needsOpportunity = (person) => ["No confirmed opportunities", "Consider next"].includes(person.suggestion);

/** Fewest opportunities first, optionally only those due one, filtered by name. */
export function rankParticipation(cohort, { needsOnly = false, search = "" } = {}) {
  const query = search.trim().toLowerCase();
  return cohort
    .filter((person) => (!needsOnly || needsOpportunity(person)) && person.name.toLowerCase().includes(query))
    .sort((a, b) => a.rate - b.rate || a.confirmed - b.confirmed || a.name.localeCompare(b.name));
}

/** Roles that have rows in the report, in the church's own order. */
export function reportRoles(report) {
  const used = new Set(report.participation.map((r) => r.role));
  return [...new Set([...(report.roleNames || []), ...used])].filter((role) => used.has(role));
}
