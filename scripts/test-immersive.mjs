import test from 'node:test';
import assert from 'node:assert/strict';
import {closeModules,loadModule} from './react-test-utils.mjs';

test.after(closeModules);
const modules=await Promise.all(['concierge','gatherings','visitPlan','atlas'].map(name=>loadModule('/src/lib/'+name+'.js')));
const api=Object.assign({},...modules);

const branches=[
 {slug:'chadwell-heath',name:'Chadwell Heath',churchName:'London Pentecostal Church',address:'Oasis Centre, Essex Rd, Romford RM6 4JA'},
 {slug:'chelmsford',name:'Chelmsford',churchName:'Chelmsford Pentecostal Church'},
 {slug:'south-london',name:'South London',churchName:'South London Pentecostal Church'},
 {slug:'branch-577260e2',name:'LPC Southend-on-sea'},
];
const matchBranch=location=>location.includes('Chelmsford')?branches[1]:location.includes('Romford')?branches[0]:undefined;
const now=Date.parse('2026-11-13T12:00:00.000Z');
const events=[
 {title:'Finished',start:'2026-11-13T08:00:00.000Z',end:'2026-11-13T09:00:00.000Z',location:'Romford'},
 {title:'Hindi Service',start:'2026-11-15T08:00:00.000Z',end:'2026-11-15T09:30:00.000Z',location:'Oasis Centre, Romford'},
 {title:'English Service',start:'2026-11-15T09:30:00.000Z',end:'2026-11-15T10:45:00.000Z',location:'Oasis Centre, Romford'},
 {title:'Malayalam Service (English translation)',start:'2026-11-15T16:30:00.000Z',end:'2026-11-15T18:30:00.000Z',location:'Chelmsford Pentecostal Church'},
 {title:'Life group',start:'2026-11-18T19:30:00.000Z',end:'2026-11-18T21:00:00.000Z',location:'Chelmsford Pentecostal Church'},
];
const pastors=[{id:'senior-pastor',name:'Pr Sam John',role:'President & Senior Minister'},{id:'pastor-2',name:'Pr Tiju Thomas',role:'Associate / Youth Pastor'}];
const ask=(query,extra={})=>api.conciergeReply(query,{branches,events,pastors,now,mine:null,matchBranch,...extra});
const text=reply=>Array.from(reply.text).join(' ');
const labels=reply=>Array.from(reply.actions,action=>action.label);

test('Relative time and party labels read naturally',()=>{
 assert.equal(api.relativeTime(now,now),'now');
 assert.equal(api.relativeTime(now+60000,now),'in 1 minute');
 assert.equal(api.relativeTime(now+45*60000,now),'in 45 minutes');
 assert.equal(api.relativeTime(now+3*3600000,now),'in 3 hours');
 assert.equal(api.relativeTime(now+26*3600000,now),'in 1 day');
 assert.equal(api.relativeTime(now+8*86400000,now),'in 8 days');
 assert.equal(api.partyLabel(1,0),'1 adult');
 assert.equal(api.partyLabel(2,1),'2 adults · 1 child');
 assert.equal(api.partyLabel(2,3),'2 adults · 3 children');
});

test('Church names, aliases and "my church" are recognised without false matches',()=>{
 const find=(query,mine=null)=>api.findBranch(query,branches,mine)?.slug;
 assert.equal(find('When is Chelmsford open?'),'chelmsford');
 assert.equal(find('directions to the main church'),'chadwell-heath');
 assert.equal(find('service in Bexleyheath'),'south-london');
 assert.equal(find('SOUTHEND times'),'branch-577260e2');
 assert.equal(find('what is on at my church',branches[1]),'chelmsford');
 assert.equal(find('my church'),undefined);
 assert.equal(find('is there a service in the south of England'),undefined);
 assert.equal(find('when is the next service'),undefined);
});

test('Calendar filters respect church, language, London day and finished events',()=>{
 const titles=filter=>Array.from(api.filterEvents(events,{now,...filter},matchBranch),event=>event.title);
 assert.deepEqual(titles({}),['Hindi Service','English Service','Malayalam Service (English translation)','Life group']);
 assert.deepEqual(titles({slug:'chelmsford'}),['Malayalam Service (English translation)','Life group']);
 assert.deepEqual(titles({language:'hindi'}),['Hindi Service']);
 assert.deepEqual(titles({day:'wednesday'}),['Life group']);
 assert.deepEqual(titles({day:'today'}),[]);
 assert.deepEqual(Array.from(api.filterEvents(events,{now:Date.parse('2026-11-14T12:00:00.000Z'),day:'tomorrow',slug:'chadwell-heath'},matchBranch),event=>event.title),['Hindi Service','English Service']);
});

test('Ask LPC answers service questions from the calendar and offers to save the event',()=>{
 const next=ask('When is the next English service?');
 assert(text(next).includes('English Service at Chadwell Heath'));
 assert(text(next).includes('Sun 15 Nov, 09:30'));
 assert(!text(next).includes('Malayalam'));
 assert(text(ask('next malayalam service')).includes('Malayalam Service (English translation) at Chelmsford'));
 const save=Array.from(next.actions).find(action=>action.run==='event');
 assert.equal(save.event.title,'English Service');
 const local=ask('what is on at Chelmsford this week');
 assert(text(local).includes('Malayalam Service (English translation) at Chelmsford'));
 assert(!text(local).includes('Hindi'));
 assert(text(ask('is there a service today')).includes('cannot see'));
 const down=ask('When is the next service?',{events:[]});
 assert(text(down).includes('not available right now'));
 assert(text(down).includes('9:30 AM English'));
});

test('Ask LPC routes visits, tours, watching and location to the right actions',()=>{
 assert.equal(Array.from(ask('Plan my first visit').actions)[0].run,'journey');
 assert.equal(Array.from(ask('I want to visit Chelmsford').actions)[0].slug,'chelmsford');
 assert.equal(Array.from(ask('I am new here, show me around').actions)[0].run,'tour');
 assert.equal(Array.from(ask('Can I watch online?').actions)[0].run,'play');
 assert.equal(Array.from(ask('Find my nearest church').actions)[0].run,'locate');
 assert(labels(ask('Can I bring my children?')).includes('Ask about Sunday School'));
 assert(text(ask('what should I wear')).includes('Come as you are'));
 assert(text(ask('how long is the service')).includes('scheduled'));
 assert(text(ask('')).includes('welcome'));
});

test('Ask LPC states only published facts and hands everything else to the office',()=>{
 const address=ask('Where is the main church?');
 assert(text(address).includes('Oasis Centre, Essex Rd, Romford RM6 4JA'));
 assert(Array.from(address.actions).some(action=>action.external&&action.href.includes('google.com/maps')));
 const missing=ask('What is the address of Chelmsford?');
 assert(text(missing).includes('not published here yet'));
 assert(!Array.from(missing.actions).some(action=>action.external));
 assert(text(ask('is there parking')).includes('not published'));
 assert(text(ask('who is the pastor')).includes('Pr Sam John serves as President & Senior Minister'));
 assert.equal(Array.from(ask('tell me about Tiju').actions)[0].href,'#/pastors/pastor-2');
 const unknown=ask('what is the wifi password');
 assert(text(unknown).includes('rather not guess'));
 assert(labels(unknown).includes('Call 020 8690 0701'));
 assert(text(ask('how do I donate')).includes('not published'));
 for(const query of ['admin login','volunteer rota password','<script>alert(1)</script>']){
  const reply=ask(query);
  assert(!JSON.stringify(reply).includes('lpcadmin'));assert(!JSON.stringify(reply).includes('#/volunteers'));
 }
});

test('Visit timeline arrives early, mentions children only when they are coming and copes without a time',()=>{
 const plan={title:'English Service',start:'2026-11-15T09:30:00.000Z',end:'2026-11-15T10:45:00.000Z',adults:2,children:0};
 const adults=Array.from(api.visitTimeline(plan));
 assert.deepEqual(adults.map(step=>step.time),['09:15','09:30','10:45']);
 assert.equal(adults[1].title,'English Service begins');
 const family=Array.from(api.visitTimeline({...plan,children:2}));
 assert.equal(family.length,4);assert.equal(family[2].title,'For your children');
 const unknown=Array.from(api.visitTimeline({title:'',start:'',end:'',adults:1,children:0}));
 assert.equal(unknown.length,1);assert.equal(unknown[0].title,'Confirm the service time');
 // British Summer Time: 09:30 UTC is 10:30 in London.
 assert.equal(Array.from(api.visitTimeline({...plan,start:'2026-07-05T09:30:00.000Z',end:'2026-07-05T10:45:00.000Z'}))[1].time,'10:30');
});

test('Atlas places churches inside the map and rejects positions beyond it',()=>{
 const [x,y]=api.projectPlace([51.5712,0.1318]);
 assert(x>380&&x<420);assert(y>320&&y<360);
 const north=api.projectPlace([51.764,0.472]),south=api.projectPlace([51.456,0.14]);
 assert(north[1]<y&&south[1]>y);assert(north[0]>x);
 assert(api.isOnAtlas([51.5406,0.7077]));
 assert(!api.isOnAtlas([53.48,-2.24]));
 assert(!api.isOnAtlas([51.5,1.4]));
});

test('Visitor features stay off the team and admin pages',async()=>{
 const {isTeamRoute}=await loadModule('/src/lib/routes.js');
 for(const path of ['/volunteers','/lpcadmin','/lpcadmin/users','/admin'])assert(isTeamRoute(path),path);
 for(const path of ['/home','/branches','/plan-your-visit','/administration'])assert(!isTeamRoute(path),path);
});
