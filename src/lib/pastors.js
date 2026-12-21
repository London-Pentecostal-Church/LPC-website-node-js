import { SENIOR_PASTOR } from "../config/site.js";

/** The senior pastor followed by saved associate pastors (with their ids). */
export function pastorsFromConfig(config) {
  return [
    SENIOR_PASTOR,
    ...Object.entries(config?.people || {}).map(([id, person]) => ({ ...person, id })),
  ];
}

export function pastorInitials(name) {
  return (name || "New pastor")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
}
