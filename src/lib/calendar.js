import { calendarColors, matchCalendarBranch } from "./branches.js";

const TIME_ZONE = "Europe/London";
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

function eventTime(event) {
  if (event.allDay) return "All day";
  const start = new Date(event.start);
  const end = new Date(event.end);
  const endDate = dayKey.format(end) !== dayKey.format(start) ? `${dateFormat.format(end)} ` : "";
  return `${timeFormat.format(start)} – ${endDate}${timeFormat.format(end)}`;
}

/**
 * Groups events on the same day at the same venue into one tile.
 * Events without a venue stay separate rather than assuming they share one.
 */
export function groupCalendarEvents(events, branches) {
  const groups = new Map();
  for (const event of events) {
    const location = (event.location || "").trim();
    const key = `${dayKey.format(new Date(event.start))}|${location ? location.toLowerCase().replace(/\s+/g, " ") : event.id}`;
    if (!groups.has(key)) groups.set(key, { key, location, events: [] });
    groups.get(key).events.push(event);
  }
  return [...groups.values()].map((group) => {
    const first = group.events[0];
    const branch = matchCalendarBranch(group.location, branches);
    return {
      key: group.key,
      location: group.location,
      start: first.start,
      date: dateFormat.format(new Date(first.start)),
      branchLabel: branch ? branch.calendarLabel || branch.name : "",
      ...calendarColors(branch?.color),
      services: group.events.map((event, index) => ({
        key: event.id || index,
        title: event.title,
        time: eventTime(event),
      })),
    };
  });
}
