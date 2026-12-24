import test from 'node:test';
import assert from 'node:assert/strict';
import ICAL from 'ical.js';
import {calendarEvents,parseCalendar} from '../worker/calendar.mjs';
import {agendaRows,calendarEventFile} from '../src/lib/calendar.js';
import {matchCalendarBranch} from '../src/lib/branches.js';
import {eventSearchEntries,publicSearchEntries,searchSite} from '../src/lib/search.js';

const feed='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:weekly-service\r\nDTSTART:20261025T093000Z\r\nDTEND:20261025T110000Z\r\nRRULE:FREQ=WEEKLY;COUNT=8\r\nSUMMARY:Sunday service\r\nEND:VEVENT\r\nEND:VCALENDAR';

test('Downloaded event preserves UTC timing and escaped multilingual text within folded iCalendar lines',()=>{
 const event={id:'service-1',title:'Prayer, worship; '+ 'പ്രാർത്ഥന '.repeat(20),location:'Church, Essex\nRoom 2',start:'2026-07-05T08:30:00.000Z',end:'2026-07-05T10:00:00.000Z'};
 const file=calendarEventFile(event);
 assert(file.split('\r\n').every(line=>Buffer.byteLength(line,'utf8')<=75));
 const parsed=new ICAL.Component(ICAL.parse(file)).getFirstSubcomponent('vevent');
 assert.equal(parsed.getFirstPropertyValue('summary'),event.title);assert.equal(parsed.getFirstPropertyValue('location'),event.location);
 assert.equal(parsed.getFirstPropertyValue('dtstart').toJSDate().toISOString(),event.start);
 assert.equal(parsed.getFirstPropertyValue('dtend').toJSDate().toISOString(),event.end);
});

test('All-day calendar download preserves London dates and exclusive end date',()=>{
 const event={id:'day',title:'Church day',allDay:true,start:'2026-07-04T23:00:00.000Z',end:'2026-07-05T23:00:00.000Z'};
 const file=calendarEventFile(event);
 assert(file.includes('DTSTART;VALUE=DATE:20260705'));assert(file.includes('DTEND;VALUE=DATE:20260706'));
});

test('Calendar branch matching retains the route slug and prefers South London over the main church',()=>{
 const branchConfig={branches:{main:{name:'Main Church',churchName:'London Pentecostal Church'},south:{name:'South London',churchName:'South London Pentecostal Church'}}};
 const result=matchCalendarBranch('South London Pentecostal Church, Bexleyheath',branchConfig.branches);assert.equal(result.slug,'south');
});
test('Upcoming calendar expands recurring events and excludes past meetings',()=>{
  const events=parseCalendar(feed,new Date('2026-10-29T12:00:00Z'));
  assert.equal(events[0].start,'2026-11-01T09:30:00.000Z');
  assert(events.every(e=>new Date(e.end)>new Date('2026-10-29T12:00:00Z')));
});
test('Calendar fetch works without AbortSignal.timeout and passes an abortable signal',async()=>{
  const originalFetch=globalThis.fetch,originalTimeout=AbortSignal.timeout;
  try {
    AbortSignal.timeout=undefined;
    globalThis.fetch=async(url,options)=>{
      assert(options.signal instanceof AbortSignal);
      assert.equal(options.redirect,'manual');
      assert.equal(options.headers.accept,'text/calendar');
      return new Response(feed);
    };
    const result=await calendarEvents('https://outlook.office365.com/calendar/test.ics');
    assert.equal(result.configured,true);
    assert(Array.isArray(result.events));
  } finally {globalThis.fetch=originalFetch;AbortSignal.timeout=originalTimeout;}
});
test('Calendar rejects redirects without following them to another host',async()=>{
  const originalFetch=globalThis.fetch;
  try {
    globalThis.fetch=async()=>new Response(null,{status:302,headers:{location:'https://other.test/private'}});
    await assert.rejects(calendarEvents('https://outlook.office365.com/calendar/redirect.ics'),/HTTP 302/);
  } finally {globalThis.fetch=originalFetch;}
});

test('Event list is in date order and matches every search word',()=>{
 const events=[{id:'b',title:'Youth night',location:'Harlow',start:'2026-12-30T19:00:00Z',end:'2026-12-30T20:00:00Z'},{id:'a',title:'Sunday service',location:'Harlow',start:'2026-12-27T10:00:00Z',end:'2026-12-27T12:00:00Z'}];
 assert.deepEqual(agendaRows(events).map(r=>r.event.id),['a','b']);
 assert.deepEqual(agendaRows(events,'harlow youth').map(r=>r.event.id),['b']);assert.equal(agendaRows(events,'nowhere').length,0);
});
test('Public search finds churches, ministers, topics and events but never team or admin pages',()=>{
 const pages=publicSearchEntries([{slug:'chelmsford',name:'Chelmsford',churchName:'Chelmsford Pentecostal Church',address:'Essex'}],[{name:'Pr Sam John',role:'President & Senior Minister'},{id:'pastor-1',name:'Pr Ann Example',role:'Associate Pastor'}]);
 const now=Date.parse('2026-12-23T12:00:00Z'),weekly=n=>({id:'w'+n,title:'Hindi service',location:'Chelmsford',start:new Date(now+n*864e5).toISOString(),end:new Date(now+n*864e5+36e5).toISOString()});
 const events=eventSearchEntries([weekly(8),weekly(1),weekly(-7)],{chelmsford:{name:'Chelmsford'}},now);
 assert.equal(events.length,1);assert.equal(events[0].event.id,'w1');
 const search=q=>searchSite(q,pages,events);
 assert.equal(search('CHELMSFORD Essex')[0].href,'#/branches/chelmsford');assert.equal(search('Sam')[0].href,'#/pastors');assert.equal(search('Ann')[0].href,'#/pastors/pastor-1');
 assert.equal(search('food bank')[0].href,'#/ministries');assert.equal(search('hindi service')[0].event.id,'w1');assert.equal(search('call')[0].href,'tel:+442086900701');
 for(const q of ['admin','username','no match here'])assert.equal(search(q).length,0);assert.equal(search('').length,5);
 assert(pages.every(e=>!e.href.includes('volunteers')&&!e.href.includes('lpcadmin')));
});
