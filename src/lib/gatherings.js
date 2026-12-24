// Upcoming services: relative times, filters and the next one to show.

export function relativeTime(start, now) {
  const minutes = Math.round((start - now) / 60000);
  if (minutes <= 0) return 'now';
  if (minutes < 60) return 'in ' + minutes + (minutes === 1 ? ' minute' : ' minutes');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return 'in ' + hours + (hours === 1 ? ' hour' : ' hours');
  const days = Math.round(hours / 24);
  return 'in ' + days + (days === 1 ? ' day' : ' days');
}

export function filterEvents(events, filter, matchBranch) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' });
  const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long' });
  const today = day.format(new Date(filter.now)), tomorrow = day.format(new Date(filter.now + 86400000));
  return events
    .filter((event) => Date.parse(event.end) > filter.now)
    .filter((event) => !filter.slug || matchBranch(event.location || '')?.slug === filter.slug)
    // "Malayalam Service (English translation)" is a Malayalam service: the first language named wins.
    .filter((event) => !filter.language || (String(event.title || '').toLowerCase().match(/hindi|malayalam|english/) || [])[0] === filter.language)
    .filter((event) => {
      if (!filter.day) return true;
      const start = new Date(event.start);
      if (filter.day === 'today') return day.format(start) === today;
      if (filter.day === 'tomorrow') return day.format(start) === tomorrow;
      return weekday.format(start).toLowerCase() === filter.day;
    })
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/**
 * The soonest timed meeting, now or ahead, at one of these churches. When
 * several start together, `also` holds the other churches.
 */
export function nextMeetingPlace(events, now, slugs, matchBranch) {
  const meetings = events
    .filter((event) => !event.allDay && Date.parse(event.end) > now)
    .map((event) => ({ event, slug: matchBranch(event.location || '')?.slug, start: Date.parse(event.start) }))
    .filter((meeting) => slugs.includes(meeting.slug))
    .sort((a, b) => a.start - b.start || slugs.indexOf(a.slug) - slugs.indexOf(b.slug));
  if (!meetings.length) return null;
  const [{ event, slug, start }] = meetings;
  const together = meetings.filter((meeting) => meeting.start === start && meeting.slug !== slug).map((meeting) => meeting.slug);
  return { event, slug, key: `${slug}|${event.start}`, live: start <= now, also: [...new Set(together)] };
}

export function nextGathering(events, now, mine, matchBranch) {
  const upcoming = events
    .filter((event) => !event.allDay && Date.parse(event.end) > now)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const own = mine ? upcoming.filter((event) => matchBranch(event.location || '')?.slug === mine.slug) : [];
  const event = own[0] || upcoming[0] || null;
  return event ? { event, own: Boolean(own[0]), live: Date.parse(event.start) <= now } : null;
}
