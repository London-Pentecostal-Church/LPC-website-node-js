// Ask LPC: guided answers from what the website already publishes. It is not a
// live chat or an AI model, and anything it cannot answer goes to the office.
import { filterEvents, relativeTime } from "./gatherings.js";

export function findBranch(query, branches, mine) {
  const q = ' ' + String(query || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  if (mine && /\smy (?:church|branch)\s/.test(q)) return mine;
  const aliases = { 'chadwell-heath': ['chadwell', 'romford', 'main church', 'mother church'], 'south-london': ['south london', 'bexleyheath'] };
  return branches.find((branch) => {
    const name = String(branch.name || '').toLowerCase().replace(/\blpc\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const first = name.split(' ')[0];
    return [name, first.length >= 6 ? first : '', ...(aliases[branch.slug] || [])].filter((word) => word.length >= 4).some((word) => q.includes(' ' + word + ' '));
  }) || null;
}

// Answers come only from what the website already publishes. Anything else is
// handed to the church office rather than guessed.
export function conciergeReply(query, data) {
  const q = ' ' + String(query || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const has = (...words) => words.some((word) => q.includes(' ' + word + ' ') || q.includes(' ' + word + 's '));
  const branch = findBranch(query, data.branches, data.mine);
  const when = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const describe = (event) => {
    const place = data.matchBranch(event.location || '');
    return event.title + (place ? ' at ' + place.name : '') + ' · ' + when.format(new Date(event.start)) + ' (' + relativeTime(Date.parse(event.start), data.now) + ')';
  };
  const churchLinks = (church) => [
    { label: 'Explore ' + church.name, href: '#/branches/' + encodeURIComponent(church.slug) },
    ...(String(church.address || '').trim() ? [{ label: 'Directions', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(church.address), external: true }] : []),
  ];
  const office = [
    { label: 'Call 020 8690 0701', href: 'tel:+442086900701' },
    { label: 'Email the office', href: 'mailto:office@londonpentecostalchurch.org?subject=lpc-website%20contact' },
  ];
  const starters = ['When is the next service?', 'Find my nearest church', 'Plan my first visit', 'Can I watch online?'];
  const reply = (text, actions = [], chips = starters) => ({ text: [].concat(text), actions, chips });

  if (!q.trim()) return reply(['Hello, and welcome. I can help with service times, finding a church, planning a visit and watching online.', 'Choose a question below or type your own.']);
  if (has('tour') || q.includes(' show me around ') || q.includes(' new here '))
    return reply('The welcome tour introduces LPC in about a minute: who we are, where we meet and how to take a first step.', [{ label: 'Start the welcome tour', run: 'tour' }], ['Plan my first visit', 'Find my nearest church']);
  if (has('expect', 'happen', 'wear', 'dress', 'clothes') || q.includes(' how long ')) {
    const next = filterEvents(data.events, { now: data.now, slug: branch?.slug }, data.matchBranch).find((event) => !event.allDay);
    const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
    return reply([
      'Come as you are. Expect worship, Bible teaching, prayer and ministry time, with a welcome for all ages.',
      'If it helps, come a few minutes early. Our welcome team can help with seating, children and questions about the service.',
      ...(next ? ['For timing: ' + next.title + ' is scheduled ' + time.format(new Date(next.start)) + ' – ' + time.format(new Date(next.end)) + '.'] : []),
    ], [{ label: 'Build my visit plan', run: 'journey', slug: branch?.slug || '' }, { label: 'Watch a service first', href: '#/watch' }], ['When is the next service?', 'Can I bring my children?']);
  }
  if (has('child', 'children', 'kid', 'sunday school', 'creche', 'baby', 'babies', 'family', 'families'))
    return reply([
      'Families are welcome. Sunday School gives children and young families a biblical foundation across our branches.',
      'At the main church, Sunday School is published as 10:30 AM. Check with your chosen church for the local arrangements.',
    ], [{ label: 'Ask about Sunday School', href: 'mailto:office@londonpentecostalchurch.org?subject=' + encodeURIComponent('lpc-website contact - Sunday School') }, { label: 'See all ministries', href: '#/ministries' }], ['Plan my first visit', 'What about young people?']);
  if (has('youth', 'teen', 'teenager', 'young'))
    return reply([
      'Christ Envoys is LPC Youth: a space for teenagers and young adults to worship, learn Scripture, form friendships and grow in faith.',
      'The youth page lists Friday at 7:00 pm for youth worship, teaching and prayer. Please ask the church office to confirm the next gathering and where to meet.',
    ], [{ label: 'Explore LPC Youth', href: '#/youth' }, { label: 'Ask about joining Youth', href: 'mailto:office@londonpentecostalchurch.org?subject=' + encodeURIComponent('lpc-website contact - Joining LPC Youth') }]);
  if (has('women', 'woman', 'ladies'))
    return reply('Women in Christ is the LPC Women’s Group, nurturing Christian growth and friendship through faith, fellowship and shared experiences.', [{ label: 'See all ministries', href: '#/ministries' }, ...office.slice(1)]);
  if (has('food bank', 'foodbank', 'food'))
    return reply('The LPC Food Bank supports our local community with nutritious meals and resources. The church office can tell you how to receive help or get involved.', [{ label: 'See all ministries', href: '#/ministries' }, ...office]);
  if (has('near', 'nearest', 'closest', 'nearby') || q.includes(' close to '))
    return reply(['I can rank our ' + data.branches.length + ' churches by distance from you.', 'Your location is used once on this device and is never sent to us.'], [{ label: 'Use my location', run: 'locate' }, { label: 'Open the church map', href: '#/branches' }], ['When is the next service?', 'Plan my first visit']);
  if (has('plan', 'visit', 'visiting') || q.includes(' first time ') || q.includes(' come along '))
    return reply(['Wonderful. I can build a personal plan: your church, the service, who is coming, when to arrive and a visit pass to keep.', 'It takes under a minute and stays on this device.'], [{ label: 'Build my visit plan', run: 'journey', slug: branch?.slug || '' }], ['What happens at a service?', 'Find my nearest church']);
  if (has('watch', 'online', 'live', 'stream', 'livestream', 'sermon', 'video', 'youtube', 'listen', 'recording'))
    return reply(['Yes. Live services and recent messages from our churches are on the Watch page.', 'You can also keep the latest service playing in a small player while you explore the site.'], [{ label: 'Play the latest service', run: 'play' }, { label: 'Open the Watch page', href: '#/watch' }], ['When is the next service?', 'Plan my first visit']);
  if (q.includes(' prayer request ') || q.includes(' pray for ') || has('contact', 'phone', 'call', 'email', 'office', 'speak', 'talk', 'telephone', 'number'))
    return reply('The church office would love to hear from you, whether it is a question, a prayer request or your first visit.', [...office, { label: 'Contact page', href: '#/contact' }]);
  const namedPastor = data.pastors.find((person) => String(person.name || '').toLowerCase().replace(/^pr\.?\s+/, '').split(/\s+/).some((part) => part.length >= 4 && q.includes(' ' + part + ' ')));
  if (namedPastor || has('pastor', 'minister', 'leader', 'founder', 'preacher', 'president')) {
    const person = namedPastor || data.pastors.find((item) => item.id === 'senior-pastor') || data.pastors[0];
    return person
      ? reply(person.name + (person.role ? ' serves as ' + person.role + '.' : ' is part of our pastoral team.') + ' You can meet the whole pastoral team on the ministers page.', [{ label: 'About ' + person.name, href: '#/pastors/' + encodeURIComponent(person.id) }, { label: 'Meet all our ministers', href: '#/pastors' }])
      : reply('You can meet our pastoral team on the ministers page.', [{ label: 'Meet our ministers', href: '#/pastors' }]);
  }
  if (has('where', 'address', 'direction', 'location', 'postcode', 'map', 'parking', 'park') || q.includes(' get there ') || q.includes(' find you ')) {
    const parking = has('parking', 'park') ? ['Parking details are not published on the website, so please check with the church office.'] : [];
    if (branch) {
      const address = String(branch.address || '').trim();
      return reply([address ? (branch.churchName || branch.name) + ' meets at ' + address + '.' : 'The address for ' + branch.name + ' is not published here yet. The church page has the latest details.', ...parking], [...churchLinks(branch), ...(parking.length ? office : [])]);
    }
    if (parking.length) return reply(parking, office);
    return reply(['We are one family across ' + data.branches.length + ' churches: ' + data.branches.map((item) => item.name).join(', ') + '.', ...parking], [{ label: 'Open the church map', href: '#/branches' }, { label: 'Use my location', run: 'locate' }]);
  }
  const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const language = ['hindi', 'malayalam', 'english'].find((word) => has(word)) || '';
  const day = has('today', 'tonight') ? 'today' : has('tomorrow') ? 'tomorrow' : weekdays.find((name) => has(name)) || '';
  if (language || day || has('when', 'time', 'next', 'service', 'event', 'week', 'weekend', 'meeting', 'calendar', 'schedule', 'gathering') || q.includes(' whats on ') || q.includes(' what is on ')) {
    if (!data.events.length)
      return reply(['The church calendar is not available right now.', 'The published main church Sunday services are 8:00 AM Hindi, 9:30 AM English and 11:00 AM Malayalam, with branch services at 4:30 PM.'], [{ label: 'Plan your visit', href: '#/plan-your-visit' }, ...office]);
    const list = filterEvents(data.events, { now: data.now, slug: branch?.slug, language, day }, data.matchBranch);
    const scope = [language ? language[0].toUpperCase() + language.slice(1) : '', 'gathering', branch ? 'at ' + branch.name : '', day ? (day === 'today' || day === 'tomorrow' ? day : 'on ' + day[0].toUpperCase() + day.slice(1)) : ''].filter(Boolean).join(' ');
    if (!list.length)
      return reply('I cannot see a ' + scope + ' in the church calendar at the moment.', [{ label: 'Browse the calendar', href: '#/home' }, ...(branch ? churchLinks(branch) : []), ...office.slice(0, 1)], ['When is the next service?', 'Find my nearest church']);
    const place = data.matchBranch(list[0].location || '');
    return reply(['The next ' + scope + ':', describe(list[0]), ...(list.length > 1 ? ['After that:', ...list.slice(1, 4).map(describe)] : [])], [{ label: 'Save it to my calendar', run: 'event', event: list[0] }, ...(place ? churchLinks(place) : []), { label: 'Build my visit plan', run: 'journey', slug: place?.slug || '' }], ['Can I watch online?', 'What happens at a service?']);
  }
  if (has('about', 'believe', 'belief', 'vision', 'mission', 'pentecostal', 'history', 'denomination') || q.includes(' who are you '))
    return reply(['LPC is all about knowing Jesus Christ and making Him known: building a spiritual house for spiritual sacrifices across London and Essex.', 'We are a community from all walks of life, a blend of new believers and established Christians.'], [{ label: 'About LPC', href: '#/about' }, { label: 'Start the welcome tour', run: 'tour' }]);
  if (has('give', 'giving', 'donate', 'donation', 'tithe', 'offering'))
    return reply('Giving details are not published on the website. The church office can help you directly.', office);
  if (branch) {
    const next = filterEvents(data.events, { now: data.now, slug: branch.slug }, data.matchBranch)[0];
    return reply([(branch.churchName || branch.name) + (String(branch.address || '').trim() ? ' meets at ' + branch.address + '.' : ' is part of the LPC family.'), ...(next ? ['Next: ' + describe(next)] : [])], [...churchLinks(branch), { label: 'Build my visit plan', run: 'journey', slug: branch.slug }]);
  }
  if (has('hello', 'hi', 'hey', 'thank', 'thanks', 'morning', 'afternoon', 'evening'))
    return reply('You are very welcome. What would you like to know about LPC?');
  return reply(['I do not have an answer to that from the website, and I would rather not guess.', 'The church office can help, or you can search the site.'], [...office, { label: 'Search the site', run: 'search' }]);
}
