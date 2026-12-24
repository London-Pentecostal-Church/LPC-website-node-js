import { matchCalendarBranch } from "./branches.js";

const PAGES = [
  ["Watch services", "/watch", "online stream live sermon worship service"],
  ["Plan your visit", "/plan-your-visit", "sunday times hindi english malayalam directions first visit family children"],
  ["Find a church", "/branches", "branches location london essex near community"],
  ["Contact LPC", "/contact", "email phone office prayer help contact"],
  ["Ministries", "/ministries", "sunday school children youth women food bank support serve fellowship"],
  ["LPC Youth", "/youth", "young people friday christ envoys discipleship"],
  ["About LPC", "/about", "beliefs history vision mission founder church"],
  ["News & upcoming events", "/home", "home announcements calendar events news"],
];

const QUICK_ACTIONS = [
  {
    title: "Call the church office",
    group: "Quick action · 020 8690 0701",
    href: "tel:+442086900701",
    keywords: "phone call ring telephone speak office",
  },
  {
    title: "Email the church office",
    group: "Quick action · Opens your email app",
    href: "mailto:office@londonpentecostalchurch.org?subject=lpc-website%20contact",
    keywords: "email write message prayer request office",
  },
];

export const searchTerms = (query) => String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);

/** Public pages, churches and ministers. Team and admin pages are never listed. */
export function publicSearchEntries(branchCards, pastors) {
  return [
    ...PAGES.map(([title, path, keywords]) => ({ title, group: "Explore", href: `#${path}`, keywords })),
    ...branchCards.map((branch) => ({
      title: branch.churchName || branch.name,
      group: "Church",
      href: `#/branches/${encodeURIComponent(branch.slug)}`,
      keywords: [branch.name, branch.address, branch.services].filter(Boolean).join(" "),
    })),
    ...pastors.map((person) => ({
      title: person.name,
      group: person.role || "Minister",
      href: person.id ? `#/pastors/${encodeURIComponent(person.id)}` : "#/pastors",
      keywords: `pastor minister ${person.role || ""}`,
    })),
  ];
}

const eventDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});
const eventDay = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", month: "long" });

/** The next occurrence of each calendar event; weekly services are listed once. */
export function eventSearchEntries(events, branches, now = Date.now()) {
  const seen = new Set();
  return events
    .filter((event) => Date.parse(event.end) > now)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .filter((event) => {
      const key = `${event.title}|${event.location || ""}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((event) => {
      const branch = matchCalendarBranch(event.location, branches);
      const place = branch?.calendarLabel || branch?.name || "";
      const start = new Date(event.start);
      return {
        title: event.title,
        group: ["Event", place, eventDate.format(start)].filter(Boolean).join(" · "),
        href: "#/home",
        keywords: ["event service calendar upcoming", place, event.location, eventDay.format(start)].filter(Boolean).join(" "),
        event,
      };
    });
}

const escapePattern = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** How strongly the search words match a title; whole-word starts count most. */
function titleScore(title, terms) {
  const text = title.toLowerCase();
  return terms.reduce((total, term) => {
    if (text.startsWith(term)) return total + 4;
    if (new RegExp(`\\b${escapePattern(term)}`).test(text)) return total + 3;
    return total + (text.includes(term) ? 2 : 0);
  }, 0);
}

/** Shortcuts, led by the church this device remembers. */
function quickActions(church) {
  if (!church) return QUICK_ACTIONS;
  const address = String(church.address || "").trim();
  const mine = {
    title: `Go to my church: ${church.name}`,
    group: "Quick action",
    href: `#/branches/${encodeURIComponent(church.slug)}`,
    keywords: "my church home local branch",
  };
  const directions = {
    title: `Directions to ${church.name}`,
    group: "Quick action · Opens maps",
    href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    keywords: `directions map travel route my church ${address}`,
    external: true,
  };
  return [...(address ? [directions] : []), mine, ...QUICK_ACTIONS];
}

/** Entries matching every word, best titles first; popular pages when empty. */
export function searchSite(query, pages, events = [], church = null) {
  const terms = searchTerms(query);
  if (!terms.length) return [...pages.slice(0, 4), ...events.slice(0, 2)];
  return [...pages, ...quickActions(church), ...events]
    .filter((entry) => terms.every((term) => `${entry.title} ${entry.group} ${entry.keywords}`.toLowerCase().includes(term)))
    .map((entry, index) => ({ entry, index, score: titleScore(entry.title, terms) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 12)
    .map(({ entry }) => entry);
}

/** Splits text into [part, isMatch] pairs for highlighting. */
export function highlightParts(text, terms) {
  if (!terms.length) return [[text, false]];
  const pattern = new RegExp(`(${terms.map(escapePattern).sort((a, b) => b.length - a.length).join("|")})`, "ig");
  return String(text).split(pattern).map((part, index) => [part, index % 2 === 1]);
}
