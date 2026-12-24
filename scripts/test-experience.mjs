import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {closeModules,loadModule} from './react-test-utils.mjs';

test.after(closeModules);
const nearby=await loadModule('/src/lib/nearby.js'),gatherings=await loadModule('/src/lib/gatherings.js'),search=await loadModule('/src/lib/search.js');
const branches=[
 {slug:'chadwell-heath',name:'Chadwell Heath',address:'Oasis Centre, Essex Rd, Romford RM6 4JA'},
 {slug:'chelmsford',name:'Chelmsford'},
 {slug:'south-london',name:'South London'},
 {slug:'branch-577260e2',name:'LPC Southend-on-sea'},
 {slug:'new-church',name:'Somewhere New'},
];

test('Nearest church ranks by distance, honours saved coordinates and leaves unplaced churches unranked',()=>{
 const rank=nearby.rankChurches;
 const fromChelmsford=rank([51.7356,0.4685],branches);
 assert.equal(fromChelmsford[0].branch.slug,'chelmsford');
 assert(fromChelmsford[0].miles<5);
 assert.equal(rank([51.46,0.14],branches)[0].branch.slug,'south-london');
 assert.equal(rank([51.54,0.71],branches)[0].branch.slug,'branch-577260e2');
 assert(!fromChelmsford.some(item=>item.branch.slug==='new-church'));
 const placed=rank([53.48,-2.24],[...branches,{slug:'new-church',name:'Somewhere New',lat:'53.4808',lng:'-2.2426'}]);
 assert.equal(placed[0].branch.slug,'new-church');
 const label=nearby.milesLabel;
 assert.equal(label(1.02),'1 mile');assert.equal(label(2.34),'2.3 miles');assert.equal(label(17.6),'18 miles');
});

test('Next gathering prefers the remembered church, reports a service in progress and ignores finished or all-day events',()=>{
 const matchCalendarBranch=location=>location.includes('Chelmsford')?{slug:'chelmsford'}:location.includes('Romford')?{slug:'chadwell-heath'}:undefined;
 const events=[
  {title:'Finished',start:'2026-11-15T06:00:00.000Z',end:'2026-11-15T07:00:00.000Z',location:'Romford'},
  {title:'Conference',start:'2026-11-15T00:00:00.000Z',end:'2026-11-17T00:00:00.000Z',allDay:true,location:'Romford'},
  {title:'Evening service',start:'2026-11-15T16:30:00.000Z',end:'2026-11-15T18:30:00.000Z',location:'Chelmsford Pentecostal Church'},
  {title:'Morning service',start:'2026-11-15T08:00:00.000Z',end:'2026-11-15T09:30:00.000Z',location:'Romford'},
 ];
 const next=(now,mine)=>gatherings.nextGathering(events,Date.parse(now),mine,matchCalendarBranch);
 const anyone=next('2026-11-15T07:30:00.000Z',null);
 assert.equal(anyone.event.title,'Morning service');assert.equal(anyone.live,false);assert.equal(anyone.own,false);
 const mine=next('2026-11-15T07:30:00.000Z',{slug:'chelmsford'});
 assert.equal(mine.event.title,'Evening service');assert.equal(mine.own,true);
 assert.equal(next('2026-11-15T08:30:00.000Z',null).live,true);
 assert.equal(next('2026-11-15T07:30:00.000Z',{slug:'harlow'}).event.title,'Morning service');
 assert.equal(next('2026-11-16T12:00:00.000Z',null),null);
});

test('Search lists each recurring event once, ranks title matches first and highlights text safely',()=>{
 const weekly=['2026-11-22','2026-11-15','2026-11-29'].map(day=>({title:'Malayalam Service',start:day+'T16:30:00.000Z',end:day+'T18:30:00.000Z',location:'Chelmsford'}));
 const entries=search.eventSearchEntries([...weekly,{title:'Past',start:'2026-11-01T10:00:00.000Z',end:'2026-11-01T11:00:00.000Z'}],{chelmsford:{name:'Chelmsford'}},Date.parse('2026-11-13T00:00:00.000Z'));
 assert.equal(entries.length,1);
 assert.equal(entries[0].event.start,'2026-11-15T16:30:00.000Z');
 assert(entries[0].group.startsWith('Event · Chelmsford · Sun 15 Nov'));
 assert(entries[0].keywords.includes('Sunday'));
 const page=title=>({title,group:'Explore',href:'#/',keywords:''});
 assert.deepEqual(search.searchSite('youth',[page('LPC Youth'),page('Youth night')]).map(entry=>entry.title),['Youth night','LPC Youth']);
 const highlight=(text,terms)=>renderToStaticMarkup(createElement('p',null,search.highlightParts(text,terms).map(([part,match],i)=>match?createElement('mark',{key:i},part):part)));
 assert.equal(highlight('<b>Chelmsford</b>',['chelm']),'<p>&lt;b&gt;<mark>Chelm</mark>sford&lt;/b&gt;</p>');
 assert.equal(highlight('Service (English)',['(eng','[']),'<p>Service <mark>(Eng</mark>lish)</p>');
 assert.equal(highlight('Sam & John',[]),'<p>Sam &amp; John</p>');
});

test('Search offers directions and a shortcut only for the church remembered on this device',()=>{
 const titles=mine=>search.searchSite('my church',[],[],mine).map(entry=>entry.title);
 assert.deepEqual(titles(null),[]);
 assert.deepEqual(titles(branches[0]).sort(),['Directions to Chadwell Heath','Go to my church: Chadwell Heath']);
 assert.deepEqual(titles(branches[1]),['Go to my church: Chelmsford']);
});

test('Calendar section, countdown and search share one calendar request and never cache a failure',async context=>{
 const api=await loadModule('/src/services/api.js');
 let calls=0,ok=false;
 context.mock.method(globalThis,'fetch',async()=>{calls++;return {ok,json:async()=>({events:[{title:'Service'}]})};});
 await assert.rejects(api.fetchCalendarEvents());
 await assert.rejects(api.fetchCalendarEvents());
 assert.equal(calls,2);
 ok=true;
 const [first,second]=await Promise.all([api.fetchCalendarEvents(),api.fetchCalendarEvents()]);
 assert.equal(calls,3);assert.equal(first,second);assert.equal(first[0].title,'Service');
});

test('The map finds the next meeting at a church it shows, and moves on once that meeting ends',()=>{
 const match=location=>['south','main','coast'].map(slug=>({slug})).find(branch=>location.includes(branch.slug));
 const at=(location,start,end,extra)=>({title:location,location,start,end,...extra});
 const events=[at('main','2026-12-27T08:00:00Z','2026-12-27T09:15:00Z'),at('coast','2026-12-27T08:00:00Z','2026-12-27T10:00:00Z'),at('south','2026-12-23T19:30:00Z','2026-12-23T21:00:00Z'),at('main','2026-12-23T00:00:00Z','2026-12-24T00:00:00Z',{allDay:true}),at('elsewhere','2026-12-23T18:00:00Z','2026-12-23T19:00:00Z')];
 const next=(time,slugs=['main','south','coast'])=>gatherings.nextMeetingPlace(events,Date.parse(time),slugs,match);
 assert.equal(next('2026-12-23T15:00:00Z').slug,'south');assert.equal(next('2026-12-23T15:00:00Z').live,false);
 assert.equal(next('2026-12-23T20:00:00Z').live,true);
 const sunday=next('2026-12-23T21:00:00Z');assert.equal(sunday.slug,'main');assert.deepEqual(sunday.also,['coast']);
 assert.equal(next('2026-12-23T15:00:00Z',['main']).slug,'main');assert.equal(next('2026-12-28T00:00:00Z'),null);
});
