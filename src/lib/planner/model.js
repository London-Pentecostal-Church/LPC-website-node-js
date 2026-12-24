// Read-only view of the planner state: who the viewer is, what they may edit,
// and the lists each view shows. Components receive one model per render;
// tests build one from fixtures with createPlannerModel().

import { landing } from "../teamAuth.js";
import { addDays, roleLabel } from "./format.js";
import {
  canServe,
  eligibleLead,
  participates,
  readiness,
  sameMeetingOccurrence,
} from "./rules.js";

export const PLANNER_TABS = [
  ["my-week", "My Week"],
  ["pastoral", "Pastoral Planner"],
  ["choir", "Choir & Media"],
  ["meetings", "Church Meetings"],
];

/** The planner pages this person's roles allow. */
export function plannerTabsFor(actor) {
  const manages = (kind) => actor.admin || Boolean(actor.manage?.includes(kind));
  const allowed = {
    "my-week": true,
    pastoral: manages("ministry"),
    choir: manages("service"),
    meetings: Boolean(actor.admin || actor.manage?.length),
  };
  return PLANNER_TABS.filter(([key]) => allowed[key]);
}

/** Links in the bar shown to a signed-in person above every page. */
export function teamMenu(actor) {
  if (!actor) return [];
  if (actor.admin)
    return [
      { href: "#/lpcadmin", label: "Main admin menu" },
      { href: "#/volunteers", label: "Weekly planner" },
      { href: "#/home", label: "Website home" },
    ];
  return [
    ...plannerTabsFor(actor).map(([key, label]) => ({ href: `#/volunteers?view=${key}`, label })),
    { href: "#/home", label: "Website home" },
  ];
}

export const ADD_VOLUNTEER = "__add_volunteer__";
export const ENABLE_ROLE = "__enable_role__:";

const branchKey = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Branch colours from the website branch settings, keyed by every alias. */
export function branchColourMap(config) {
  const colours = new Map();
  for (const [slug, branch] of Object.entries(config?.branches || {})) {
    if (!/^#[0-9a-f]{6}$/i.test(branch.color || "")) continue;
    const aliases = [slug, branch.name, branch.churchName];
    if (slug === "chadwell-heath") aliases.push("Main Church");
    for (const alias of aliases.filter(Boolean)) colours.set(branchKey(alias), branch.color);
  }
  return colours;
}

/** CSS variables for a meeting tile in its branch colour, with readable text. */
export function branchStyle(colours, branchName) {
  const colour = colours?.get(branchKey(branchName)) || "#159392";
  const rgb = colour
    .slice(1)
    .match(/../g)
    .map((value) => parseInt(value, 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return { "--wp-branch-colour": colour, "--wp-branch-foreground": luminance > 0.179 ? "#000000" : "#ffffff" };
}

/** Branch names for filters and forms: website branches, then any in use. */
export function plannerBranches(config, state) {
  return [
    ...new Set([
      "Main Church",
      ...Object.entries(config?.branches || {})
        .map(([slug, b]) => (slug === "chadwell-heath" ? "Main Church" : b.name))
        .filter(Boolean),
      ...(state?.services || []).map((s) => s.branch),
      ...(state?.members || []).flatMap((m) => m.branches),
    ]),
  ];
}

/** Access groups offered above the user picker. */
export const ACCESS_GROUPS = [
  ["all", "All people"],
  ["scheduler", "Schedulers"],
  ["login", "Volunteers with login"],
  ["profile", "Profiles without login"],
  ["inactive", "Inactive people"],
];

export function memberMatchesAccess(member, group = "all") {
  if (group === "scheduler") return member.active && !!member.manage?.length;
  if (group === "login") return member.active && !!member.username && !member.manage?.length;
  if (group === "profile") return member.active && !member.username;
  if (group === "inactive") return !member.active;
  return true;
}

/** Users for the picker, filtered by access group and by name, username or email. */
export function memberChoices(members, query = "", group = "all") {
  const search = query.trim().toLocaleLowerCase();
  return members
    .filter((m) => memberMatchesAccess(m, group))
    .filter((m) => !search || [m.name, m.username, m.email].some((value) => String(value || "").toLocaleLowerCase().includes(search)))
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((m) => [m.id, `${m.name} · ${m.username || "Profile only"}${m.active ? "" : " · Inactive"}`]);
}

/**
 * Builds the model.
 * @param {object} input
 * @param {object} input.state planner data from /api/volunteers
 * @param {string} [input.tab] current view
 * @param {string} [input.kind] "ministry" or "service" for team setup
 * @param {string|null} [input.viewedMemberId] admin viewing another person's week
 * @param {string} [input.weekStart] Monday of the shown week
 * @param {string} [input.branch] planner branch filter ("" = all)
 * @param {string} [input.team] planner team filter ("" = all)
 * @param {string} [input.focus] action board tile: all, pastor, covered or team
 * @param {string[]} [input.branches] branch names
 * @param {Map} [input.colours] branch colours from branchColourMap()
 */
export function createPlannerModel({
  state,
  tab = "my-week",
  kind = "service",
  viewedMemberId = null,
  weekStart = "",
  branch = "",
  team = "",
  focus = "all",
  branches = ["Main Church"],
  colours = new Map(),
}) {
  const actor = state.actor;
  const members = state.members || [];
  const sessions = state.sessions || [];
  const member = (id) => members.find((m) => m.id === id);
  const name = (id) => member(id)?.name || "Unassigned";

  const canMeetings = () => !!(actor.admin || actor.manage?.includes("ministry"));
  const isCoordinator = () => !!(actor.admin || actor.manage?.length);
  const ownMemberId = () => state.personalMemberId || (actor.admin ? null : actor.id);
  const personalId = () => (actor.admin && viewedMemberId ? viewedMemberId : ownMemberId());

  /** The shown person's duties at a session, including standby cover. */
  const ownDuties = (session) => {
    const id = personalId();
    if (!id) return [];
    return [
      ...session.slots.filter((slot) => slot.main === id || slot.backup === id),
      ...(session.emergencyCover?.memberId === id
        ? [{ id: "emergency-cover", role: "Branch prayer leader", main: id, emergency: true }]
        : []),
    ];
  };

  const availability = (session, id) => member(id)?.availability?.[session.id] || "unsure";

  const model = {
    state,
    actor,
    tab,
    kind,
    weekStart,
    branch,
    team,
    focus,
    branches,
    viewedMemberId,
    member,
    name,
    canMeetings,
    isCoordinator,
    ownMemberId,
    personalId,
    ownDuties,
    ownDuty: (session) => ownDuties(session)[0],
    availability,
    branchStyle: (branchName) => branchStyle(colours, branchName),

    /** Manages the current team-setup planner. */
    manager: () => !!(actor.admin || actor.manage?.includes(kind)),
    canEdit: (session) => !!(actor.admin || actor.manage?.includes(session?.kind)),

    teams: () => [
      ...new Set(["Malayalam", "English", ...(state.services || []).map((s) => s.team), ...members.flatMap((m) => m.teams)]),
    ],

    accessRole: () =>
      actor.admin
        ? "Site administrator"
        : actor.manage?.length
          ? actor.manage.map((k) => (k === "ministry" ? "Pastoral scheduler" : "Choir & media scheduler")).join(" · ")
          : "Volunteer",

    visibleTabs: () => plannerTabsFor(actor),

    /** The series behind this session can still be edited. */
    editableMeeting: (session) =>
      canMeetings() && !!state.meetings?.some((meeting) => meeting.id === session.meetingId && !meeting.archived),

    /** Sessions in the shown week; planner filters do not apply to My Week. */
    selectedSessions: () =>
      sessions
        .filter(
          (s) =>
            s.date >= weekStart &&
            s.date <= addDays(weekStart, 6) &&
            (tab === "my-week" || ((!branch || s.branch === branch) && (!team || s.team === team))),
        )
        .sort((a, b) => (a.date + a.time + a.branch).localeCompare(b.date + b.time + b.branch)),

    /** One entry per meeting where the shown person serves or schedules. */
    personalMeetings: (list) => {
      const id = personalId();
      const mine = list.filter((s) => ownDuties(s).length || (id && s.leadId === id));
      return mine.filter((s, index) => !mine.slice(0, index).some((other) => sameMeetingOccurrence(s, other)));
    },

    related: (session) => sessions.filter((other) => sameMeetingOccurrence(session, other)),

    /** Everyone assigned across both lanes of a meeting, plus schedulers. */
    serviceTeam: (session) => {
      const related = sessions.filter((other) => sameMeetingOccurrence(session, other));
      return {
        rows: related.flatMap((other) => other.slots.filter((slot) => slot.main || slot.backup)),
        schedulers: [...new Set(related.map((other) => other.leadId).filter(Boolean))],
      };
    },

    /** Badge on a meeting tile: readiness, or the pastor in charge on Choir & Media. */
    plannerBadge: (session) => {
      const r = readiness(session);
      if (tab !== "choir" || session.cancelled)
        return { label: r.label, className: r.code === "ready" ? "vs-green" : r.code === "pastor-needed" ? "vs-red" : "" };
      return {
        label: r.pastorId ? "Pastor in charge: " + name(r.pastorId) : "Pastor in charge: Not assigned — action needed",
        className: r.pastorId ? "vs-green" : "vs-red",
      };
    },

    /**
     * Options for a main/reserve select. Eligible, not-unavailable people
     * first (available, then unsure), then for choir/media meetings team
     * members who could be enabled for the role, then "Add volunteer".
     */
    memberOptions: (session, slot, current) => {
      const rank = (m) => ({ available: 0, unsure: 1, unavailable: 2 })[m.availability?.[session.id] || "unsure"];
      const list = members
        .filter((m) => canServe(m, session, slot.role) && m.availability?.[session.id] !== "unavailable")
        .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
      const choices = [];
      if (current && !list.some((m) => m.id === current))
        choices.push({ value: current, label: `${name(current)} · No longer eligible or unavailable — replace`, ineligible: true });
      choices.push({ value: "", label: "Choose a person" });
      for (const m of list)
        choices.push({
          value: m.id,
          memberId: m.id,
          label: `${m.name}${!m.active ? " · Inactive" : m.availability?.[session.id] === "unavailable" ? " · Unavailable" : ""}`,
        });
      if (session.kind === "service")
        for (const m of members
          .filter((m) => participates(m, session) && !m.skills.includes(slot.role) && m.availability?.[session.id] !== "unavailable")
          .sort((a, b) => a.name.localeCompare(b.name)))
          choices.push({ value: ENABLE_ROLE + m.id, memberId: m.id, label: `${m.name} · enable for ${roleLabel(slot.role)}…` });
      choices.push({ value: ADD_VOLUNTEER, label: "+ Add volunteer…" });
      return choices;
    },

    /** Scheduler choices; a current scheduler who no longer qualifies is flagged. */
    leadChoices: (context, current = "") => {
      const list = members.filter((m) => eligibleLead(m, context.kind, context));
      const stale = !!current && !list.some((m) => m.id === current);
      return { stale, staleLabel: stale ? `${name(current)} · No longer eligible — replace` : "", list };
    },

    /** Cover requests the viewer is part of or schedules. */
    visibleSwaps: () =>
      (state.swaps || []).filter((w) => {
        const session = sessions.find((s) => s.id === w.sessionId);
        return (
          w.from === actor.id ||
          w.to === actor.id ||
          actor.admin ||
          actor.manage?.includes(session?.kind) ||
          session?.leadId === actor.id
        );
      }),
  };
  return model;
}

/**
 * The view a person may open. Unknown or unpermitted views fall back to My
 * Week; the users page always shows Members for an administrator.
 */
export function resolveView({ tab, kind, actor, usersPage = false }) {
  const isCoordinator = actor.admin || actor.manage?.length;
  let view = tab;
  let plannerKind = kind;
  if ((view === "members" && !actor.admin) || (view === "settings" && !(actor.admin || actor.manage?.includes(plannerKind))))
    view = "my-week";
  if (view === "settings" && plannerKind === "ministry") view = "pastoral";
  if (usersPage && actor.admin) view = "members";
  if (!isCoordinator && !["my-week", "updates"].includes(view)) view = "my-week";
  if (!actor.admin && view === "pastoral" && !actor.manage?.includes("ministry")) view = "my-week";
  if (!actor.admin && view === "choir" && !actor.manage?.includes("service")) view = "my-week";
  if (view === "pastoral") plannerKind = "ministry";
  if (view === "choir") plannerKind = "service";
  return { tab: view, kind: plannerKind };
}

/** View state after "← Back to …" inside the planner: the person's landing view, own week. */
export function landingView(actor) {
  const tab = landing(actor).view;
  return { tab, kind: tab === "pastoral" ? "ministry" : "service", viewedMemberId: null };
}
