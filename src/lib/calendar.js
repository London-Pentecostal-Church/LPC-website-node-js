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
        event,
      })),
    };
  });
}

/** An iCalendar (.ics) file for one event, with long lines folded at 75 bytes. */
export function calendarEventFile(event, stamp = new Date()) {
  const escape = (value) =>
    String(value || "").replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
  const utc = (value) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const date = (value) => (event.allDay ? dayKey.format(new Date(value)).replaceAll("-", "") : utc(value));
  const suffix = event.allDay ? ";VALUE=DATE" : "";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LPC//Church Events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${encodeURIComponent(`${event.id || event.title}-${event.start}`)}@lpc-website`,
    `DTSTAMP:${utc(stamp)}`,
    `DTSTART${suffix}:${date(event.start)}`,
    `DTEND${suffix}:${date(event.end)}`,
    `SUMMARY:${escape(event.title)}`,
    `LOCATION:${escape(event.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const encoder = new TextEncoder();
  const fold = (line) => {
    const folded = [];
    let part = "";
    let bytes = 0;
    for (const character of line) {
      const length = encoder.encode(character).length;
      if (bytes + length > 75) {
        folded.push(part);
        part = " ";
        bytes = 1;
      }
      part += character;
      bytes += length;
    }
    return [...folded, part].join("\r\n");
  };
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

const fullDate = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, dateStyle: "full" });
const rowDate = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** Full date and time of an event, in London time. */
export function eventWhen(event) {
  const start = new Date(event.start);
  const end = new Date(event.end);
  if (event.allDay) return `${fullDate.format(start)} · All day`;
  const endDay = fullDate.format(start) !== fullDate.format(end) ? `${fullDate.format(end)} · ` : "";
  return `${fullDate.format(start)} · ${timeFormat.format(start)} – ${endDay}${timeFormat.format(end)}`;
}

/** Events in date order, keeping those that match every word of the search. */
export function agendaRows(events, query = "") {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return [...events]
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((event) => ({
      event,
      when: rowDate.format(new Date(event.start)),
      time: event.allDay ? "All day" : timeFormat.format(new Date(event.start)),
    }))
    .filter(({ event, when }) => {
      const text = `${event.title} ${event.location || ""} ${when}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    });
}
