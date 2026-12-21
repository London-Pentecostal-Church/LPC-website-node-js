// Eligibility and meeting rules shared by the planner views. These mirror the
// server-side checks in worker/volunteers.js so choices offered in the browser
// are the choices the server will accept.

import { today } from "./format.js";

export const PASTOR_ROLE = "Ministry volunteer";
export const PRAYER_LEADER_ROLE = "Branch prayer leader";
export const NON_CHOIR_ROLES = [PASTOR_ROLE, PRAYER_LEADER_ROLE];

/** Active, and a member of the meeting's service team and branch. */
export function participates(member, context) {
  return !!member?.active && member.teams.includes(context.team) && member.branches.includes(context.branch);
}

/** Can take this role at this meeting. */
export function canServe(member, context, role) {
  return participates(member, context) && member.skills.includes(role);
}

/** Can be the scheduler of this planner (independent of serving skills). */
export function eligibleLead(member, plannerKind, context) {
  return !!member?.active && !!member.manage?.includes(plannerKind) && (!context || participates(member, context));
}

/** Whether two sessions are the pastoral and choir lanes of one meeting. */
export function sameMeetingOccurrence(a, b) {
  if (a.id === b.id) return true;
  const normal = (value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  const title = (value) => normal(String(value || "").replace(/^DEMO\s*[-·]\s*/i, ""));
  const samePlaceAndTime =
    normal(a.branch) === normal(b.branch) && normal(a.team) === normal(b.team) && a.date === b.date && a.time === b.time;
  if (!samePlaceAndTime) return false;
  if (a.occurrenceId && a.occurrenceId === b.occurrenceId) return true;
  if (a.meetingId && a.meetingId === b.meetingId && title(a.name) === title(b.name)) return true;
  return !!title(a.name) && title(a.name) === title(b.name);
}

/** The server's readiness summary, with a safe fallback for older data. */
export function readiness(session) {
  return (
    session.readiness || {
      code: session.cancelled ? "cancelled" : "pastor-needed",
      label: session.cancelled ? "Cancelled" : "Pastor needed",
      pastorId: "",
      emergencyMemberId: "",
      choirLeadId: "",
      otherVacancies: 0,
    }
  );
}

export const readinessClass = (session) => {
  const code = readiness(session).code;
  return code === "ready" ? "vs-green" : code === "pastor-needed" ? "vs-red" : "";
};

const findMember = (members, id) => members.find((m) => m.id === id);

/** An upcoming assignment whose person no longer meets the requirements. */
export function needsReview(session, members) {
  if (session.cancelled || session.date < today()) return false;
  const invalid = (id, role) => id && !canServe(findMember(members, id), session, role);
  return (
    session.slots.some((slot) => [slot.main, slot.backup].some((id) => invalid(id, slot.role))) ||
    !!invalid(session.emergencyCover?.memberId, PRAYER_LEADER_ROLE)
  );
}

/** Reserve pastors across both lanes of one meeting. */
export function pastorReserveIds(session, sessions) {
  return [
    ...new Set(
      sessions
        .filter((other) => !other.cancelled && other.kind === "ministry" && sameMeetingOccurrence(session, other))
        .flatMap((other) => other.slots.filter((slot) => slot.role === PASTOR_ROLE && slot.backup).map((slot) => slot.backup)),
    ),
  ];
}

/** Count of choir/media places that still need a valid, available person. */
export function choirTeamBadge(session, members) {
  const gaps = session.slots
    .filter((slot) => !NON_CHOIR_ROLES.includes(slot.role))
    .filter((slot) => {
      const member = findMember(members, slot.main);
      return !slot.main || !canServe(member, session, slot.role) || member?.availability?.[session.id] === "unavailable";
    }).length;
  return {
    label: gaps ? `${gaps} choir/media place${gaps === 1 ? "" : "s"} to arrange` : "Choir & media assigned",
    className: gaps ? "" : "vs-green",
  };
}

/** Sessions that overlap in time and already use this person. */
export function overlappingSessions(session, memberId, sessions) {
  if (!session || !memberId) return [];
  const start = Date.parse(`${session.date}T${session.time}:00Z`);
  return sessions.filter((other) => {
    if (sameMeetingOccurrence(other, session) || other.cancelled) return false;
    const otherStart = Date.parse(`${other.date}T${other.time}:00Z`);
    const overlaps = otherStart < start + session.duration * 60000 && otherStart + other.duration * 60000 > start;
    return (
      overlaps &&
      (other.emergencyCover?.memberId === memberId || other.slots.some((slot) => slot.main === memberId || slot.backup === memberId))
    );
  });
}

/**
 * Which assignment choices to hide or disable. `rows` is the current form:
 * [{ id, main, backup }]. A person cannot be main and reserve of the same
 * role, or take a role while recorded as the standby prayer leader. Other
 * roles at the same meeting stay available.
 */
export function blockedChoice(rows, slotId, position, memberId, emergencyMemberId = "") {
  const row = rows.find((r) => r.id === slotId);
  const current = row?.[position] || "";
  const paired = row?.[position === "main" ? "backup" : "main"] || "";
  return !!memberId && memberId !== current && (paired === memberId || emergencyMemberId === memberId);
}
