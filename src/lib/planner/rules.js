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
export function choirTeamGapCount(session, members) {
  return session.slots
    .filter((slot) => !NON_CHOIR_ROLES.includes(slot.role))
    .filter((slot) => {
      const member = findMember(members, slot.main);
      return !slot.main || !canServe(member, session, slot.role) || member?.availability?.[session.id] === "unavailable";
    }).length;
}

export function choirTeamBadge(session, members) {
  const gaps = choirTeamGapCount(session, members);
  return {
    label: gaps ? `${gaps} choir/media place${gaps === 1 ? "" : "s"} to arrange` : "Choir & media assigned",
    className: gaps ? "" : "vs-green",
  };
}

/** The meetings behind each "This week's focus" tile. */
export function plannerWorklists(list, view, members) {
  const active = list.filter((s) => !s.cancelled);
  return {
    all: list,
    pastor: active.filter((s) => !readiness(s).pastorId),
    covered: active.filter((s) => !!readiness(s).pastorId),
    team: view === "choir" ? active.filter((s) => choirTeamGapCount(s, members) > 0) : [],
  };
}

const londonClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The instant a meeting starts, allowing for British Summer Time. */
function startInstant(session) {
  const wall = Date.parse(session.date + "T" + session.time + ":00Z");
  let utc = wall;
  for (let i = 0; i < 3; i++) {
    const parts = londonClock.formatToParts(new Date(utc));
    const value = (key) => Number(parts.find((p) => p.type === key).value);
    utc += wall - Date.UTC(value("year"), value("month") - 1, value("day"), value("hour"), value("minute"));
  }
  return utc;
}

const TRAVEL_MINUTES = 60;

/**
 * Why one person cannot hold duties at both meetings, or null. Duties may not
 * overlap (reserve cover may, at the same branch), and different branches need
 * an hour between events.
 */
export function bookingRestriction(a, b, aPosition = "main", bPosition = "main") {
  const aStart = startInstant(a);
  const bStart = startInstant(b);
  const aEnd = aStart + a.duration * 60000;
  const bEnd = bStart + b.duration * 60000;
  const branch = (value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  const sameBranch = branch(a.branch) === branch(b.branch);
  if (aStart < bEnd && bStart < aEnd)
    return sameBranch && (aPosition === "backup" || bPosition === "backup") ? null : { type: "overlap", gapMinutes: 0, requiredMinutes: 0 };
  if (sameBranch) return null;
  const gap = aEnd <= bStart ? bStart - aEnd : aStart - bEnd;
  if (gap >= TRAVEL_MINUTES * 60000) return null;
  return {
    type: "travel",
    gapMinutes: Math.round(gap / 60000),
    requiredMinutes: TRAVEL_MINUTES,
    earliestStart: new Date((aEnd <= bStart ? aEnd : bEnd) + TRAVEL_MINUTES * 60000).toISOString(),
  };
}

/** Other meetings that stop this person taking `position` here: [{ session, rule }]. */
export function bookingClashes(session, memberId, position, sessions) {
  if (!session || !memberId) return [];
  return sessions.flatMap((other) => {
    if (sameMeetingOccurrence(other, session) || other.cancelled || other.deleted || other.deletedAt) return [];
    const main = other.emergencyCover?.memberId === memberId || other.slots.some((slot) => slot.main === memberId);
    if (!main && !other.slots.some((slot) => slot.backup === memberId)) return [];
    const rule = bookingRestriction(session, other, position, main ? "main" : "backup");
    return rule ? [{ session: other, rule }] : [];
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
