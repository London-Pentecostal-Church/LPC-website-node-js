// Date and label helpers for the weekly planner. All dates are ISO
// (YYYY-MM-DD) strings in London time.

const LONDON = "Europe/London";

export function today() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: LONDON,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (key) => parts.find((p) => p.type === key).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function addDays(iso, days) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function monday(iso) {
  const d = new Date(iso + "T12:00:00Z");
  return addDays(iso, -((d.getUTCDay() + 6) % 7));
}

const noon = (iso) => new Date(iso + "T12:00:00Z");

/** "Sun 6 Jan 2030" */
export const longDate = (iso) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: LONDON,
  }).format(noon(iso));

/** "6 Jan" */
export const shortDate = (iso) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: LONDON }).format(noon(iso));

/** "Sun" */
export const weekdayLabel = (iso) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: LONDON }).format(noon(iso));

/** Date and time of a saved change, e.g. "6 Jan 2030, 09:30". */
export const stamp = (value) =>
  value
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: LONDON }).format(new Date(value))
    : "";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Weekly · Sunday · 09:30", or the date(s) of a one-off or daily series. */
export function meetingPatternLabel(meeting) {
  if (meeting.recurrence === "once") return `One-off · ${longDate(meeting.startDate)} · ${meeting.time}`;
  if (meeting.recurrence === "daily")
    return `Daily · ${longDate(meeting.startDate)} – ${longDate(meeting.endDate)} · ${meeting.time}`;
  return `Weekly · ${WEEKDAYS[meeting.day]} · ${meeting.time}`;
}

/** A real calendar date in YYYY-MM-DD form. */
export function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const parsed = noon(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Whether a session has not started yet (London time). */
export function isUpcoming(session) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: LONDON,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  return `${session.date}T${session.time}` >= `${today()}T${time}`;
}

/** Display names for stored role keys. */
export const roleLabel = (role) =>
  role === "Ministry volunteer" ? "Pastor" : role === "Branch prayer leader" ? "Standby prayer leader" : role;

export const meetingTitle = (name) =>
  String(name || "")
    .replace(/^DEMO\s*[-·]\s*/, "")
    .replace(/^Ministry Allocation$/, "Evening Prayer Meeting");

export const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Two-digit values for the hour and minute selects. */
export const twoDigitValues = (count) => Array.from({ length: count }, (_, index) => String(index).padStart(2, "0"));

/** Reads the 24-hour time from a form that contains the TimeField selects. */
export const timeValue = (form) => `${form.get("time-hour")}:${form.get("time-minute")}`;
