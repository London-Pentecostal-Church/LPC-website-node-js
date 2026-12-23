import { renderToStaticMarkup } from 'react-dom/server';
import { ADMIN_TOOL_GROUPS } from '../src/lib/admin.js';
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { closeModules, h, loadModule, renderPlanner } from './react-test-utils.mjs';
import { listSourceFiles } from './source-files.mjs';
import { landing, signOut } from '../src/lib/teamAuth.js';
import { timeValue } from '../src/lib/planner/format.js';
import { createPlannerModel, landingView, memberChoices, resolveView, teamMenu } from '../src/lib/planner/model.js';

after(closeModules);

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Meeting tiles start collapsed while critical cover and personal responsibilities remain visible', async () => {
  const { MeetingTile } = await loadModule('/src/components/volunteers/MeetingTile.jsx');
  const session = {
    id: 'sunday', kind: 'ministry', name: 'Sunday Service', branch: 'Main Church', team: 'English', time: '09:30', date: '2030-01-06',
    readiness: { code: 'pastor-needed', label: 'Pastor needed', pastorId: '' },
    slots: [{ id: 'sound', role: 'Sound operator', main: '', backup: '' }, { id: 'camera', role: 'Camera operator', main: '', backup: '' }],
  };
  for (const tab of ['my-week', 'pastoral', 'choir', 'meetings']) {
    const model = createPlannerModel({ state: { actor: { id: 'x', admin: true }, members: [], sessions: [session] }, tab });
    const html = await renderPlanner(
      h(MeetingTile, { session, duty: 'Sound operator', personal: true }, h('button', null, 'Edit meeting details')),
      { model },
    );
    const [summary, body] = html.split('<div class="wp-card-body">');
    assert(html.startsWith('<details '));
    assert(!html.slice(0, html.indexOf('>')).includes(' open'));
    assert(summary.includes(tab === 'choir' ? 'Pastor in charge: Not assigned — action needed' : 'Pastor needed'));
    assert(summary.includes('09:30'));
    assert(summary.includes('Sound operator'));
    assert(summary.includes('My duty:'));
    assert(!summary.includes('Your responsibility:'));
    assert(!summary.includes('Not arranged — action needed'));
    assert(!summary.includes('Edit meeting details'));
    assert(body.includes('Edit meeting details'));
    if (tab === 'choir') assert(summary.includes('2 choir/media places to arrange'));
  }
});

test('Meeting time controls retain every minute and submit 24-hour time without a native clock popup', async () => {
  const { TimeField } = await loadModule('/src/components/volunteers/controls.jsx');
  const html = await renderPlanner(h(TimeField, { value: '19:37' }));
  assert(!html.includes('type="time"'));
  assert.equal((html.match(/<option /g) || []).length, 84);
  assert(html.includes('value="19" selected'));
  assert(html.includes('value="37" selected'));
  for (const [hour, minute] of [['00', '00'], ['19', '37'], ['23', '59']]) {
    assert.equal(timeValue(new Map([['time-hour', hour], ['time-minute', minute]])), hour + ':' + minute);
  }
  const state = actor => ({ actor, members: [], sessions: [], meetings: [{ id: 'regular' }, { id: 'ended', archived: true }] });
  const model = createPlannerModel({ state: state({ manage: ['ministry'] }) });
  assert.equal(model.editableMeeting({ meetingId: 'regular' }), true);
  assert.equal(model.editableMeeting({ meetingId: 'missing' }), false);
  assert.equal(model.editableMeeting({ meetingId: 'ended' }), false);
  assert.equal(createPlannerModel({ state: state({ manage: ['service'] }) }).editableMeeting({ meetingId: 'regular' }), false);
});

test('Role menus expose only the permitted planner lanes and always offer sign-out', async () => {
  const { default: PlannerHeader } = await loadModule('/src/components/volunteers/PlannerHeader.jsx');
  for (const actor of [
    { name: 'Volunteer', manage: [] },
    { name: 'Pastoral scheduler', manage: ['ministry'] },
    { name: 'Choir scheduler', manage: ['service'] },
    { name: 'Both schedulers', manage: ['ministry', 'service'] },
    { name: 'Administrator', admin: true },
  ]) {
    const model = createPlannerModel({ state: { actor, notifications: [], members: [], sessions: [] }, weekStart: '2030-01-01' });
    const html = await renderPlanner(h(PlannerHeader, { usersPage: false }), { model });
    assert(html.includes('Sign out'));
    assert(html.includes('aria-label="Signed-in account" class="wp-account-identity" role="group"'));
    assert(html.includes('<strong class="wp-account-name">'+actor.name+'</strong>'));
    assert(html.includes('<b>Role:</b>'));
    assert(!html.includes('Sign in as another account'));
    assert(!html.includes('data-tab="meetings" class="vs-btn vs-btn--secondary">Church meetings'));
    assert.equal(html.includes('data-tab="pastoral"'), !!(actor.admin || actor.manage?.includes('ministry')));
    assert.equal(html.includes('data-tab="choir"'), !!(actor.admin || actor.manage?.includes('service')));
    assert.equal(html.includes('Members &amp; skills'), !!actor.admin);
    assert(!html.includes('Create account'));
    // The planner's own header has no return link; only the users page does.
    assert(!html.includes('aria-label="Return navigation"'));
    if (actor.admin) {
      const users = await renderPlanner(h(PlannerHeader, { usersPage: true }), { model });
      assert(read('src/components/layout/SiteLayout.jsx').includes('        <TeamMenu />'));
      assert.equal(teamMenu({ admin: true })[0].href, '#/lpcadmin');
    }
  }
});

function fakeBrowser(respond) {
  const calls = [];
  const location = { hash: '#/volunteers', reload: () => calls.push('reload') };
  globalThis.window = { location };
  globalThis.fetch = async (path, options) => { calls.push(path); return respond(path, options); };
  return { calls, location };
}

test('Account switching clears both sessions and reloads the sign-in screen', async () => {
  const { calls, location } = fakeBrowser(async () => ({ ok: true, json: async () => ({ actor: null }) }));
  location.hash = '#/lpcadmin';
  await signOut();
  assert.deepEqual(calls, ['/api/volunteers/logout', '/api/admin/logout', '/api/volunteers/session', 'reload']);
  assert.equal(location.hash, '#/volunteers');
});

test('Failed logout or a retained session never switches to another account', async () => {
  for (const failedPath of ['/api/volunteers/logout', '/api/admin/logout', '/api/volunteers/session', 'retained-session']) {
    const { calls, location } = fakeBrowser(async path => ({
      ok: path !== failedPath,
      json: async () => ({ actor: failedPath === 'retained-session' ? { admin: true } : null }),
    }));
    location.hash = '#/lpcadmin';
    await assert.rejects(signOut());
    assert(!calls.includes('reload'));
    assert.equal(location.hash, '#/lpcadmin');
  }
  // The planner and the admin sign-out share one module; no legacy globals remain.
  assert(!read('src/main.jsx').includes('assets/js/'));
  assert(read('src/context/SiteDataProvider.jsx').includes('logoutAdmin: signOut'));
  for (const path of await listSourceFiles()) assert(!readFileSync(path, 'utf8').match(/window\.LPC(TeamAuth|Volunteers)\b/), path);
});

test('Main admin opens a dedicated, administrator-only user management route', async () => {
  const tools = ADMIN_TOOL_GROUPS.flatMap((group) => group.tools.map(([path]) => path));
  assert(tools.includes('users') && tools.indexOf('users') < tools.indexOf('volunteers'));
  // The users route sits inside the admin-only guard and opens the planner's users page.
  const routes = read('src/routes.jsx');
  const guarded = routes.slice(routes.indexOf('<Route element={<RequireAdmin />}>'));
  const guardEnd = guarded.indexOf('\n        </Route>');
  assert(guardEnd > 0);
  assert(guarded.slice(0, guardEnd).includes('<Route path="lpcadmin/users" element={<VolunteersPage usersPage />} />'));
  assert(read('src/components/admin/RequireAdmin.jsx').includes('isAdmin ? <Outlet /> : <AdminLoginPage />'));

  const actor = { name: 'Administrator', admin: true };
  assert.equal(resolveView({ tab: 'my-week', kind: 'service', actor, usersPage: true }).tab, 'members');
  assert.equal(resolveView({ tab: 'members', kind: 'service', actor: { manage: ['service'] }, usersPage: true }).tab, 'my-week');
  const { default: PlannerHeader } = await loadModule('/src/components/volunteers/PlannerHeader.jsx');
  const model = createPlannerModel({ state: { actor, notifications: [], members: [], sessions: [] }, tab: 'members' });
  const html = await renderPlanner(h(PlannerHeader, { usersPage: true }), { model });
  assert(html.includes('<h1>Users &amp; access</h1>'));
  assert(teamMenu(actor).some((item) => item.href === '#/lpcadmin'));
  assert(!html.includes('Coordinator settings'));
  assert(read('src/components/volunteers/VolunteerPlanner.jsx').includes('planner && usersPage && actor?.admin ? " wp-users-page"'));
});

test('Team menu shows admins the admin links, each role its own pages and visitors nothing', async () => {
  const labels = (actor) => teamMenu(actor).map((item) => item.label);
  assert.deepEqual(labels(null), []);
  assert.deepEqual(labels({ admin: true }), ['Main admin menu', 'Weekly planner', 'Website home']);
  assert.deepEqual(labels({ manage: ['ministry'] }), ['My Week', 'Pastoral Planner', 'Church Meetings', 'Website home']);
  assert.deepEqual(labels({ manage: ['service'] }), ['My Week', 'Choir & Media', 'Church Meetings', 'Website home']);
  assert.deepEqual(labels({ manage: [] }), ['My Week', 'Website home']);
  const { TeamSessionContext } = await loadModule('/src/context/teamSessionContext.js');
  const { default: TeamMenu } = await loadModule('/src/components/layout/TeamMenu.jsx');
  const render = (actor) => renderToStaticMarkup(h(TeamSessionContext.Provider, { value: { actor } }, h(TeamMenu)));
  assert.equal(render(null), '');
  assert(!render({ manage: ['service'] }).includes('lpcadmin'));
  assert(render({ admin: true }).includes('#/lpcadmin'));
});

test('Return destinations match each role and links work even when the URL already matches', async () => {
  const { LandingNavigation } = await loadModule('/src/components/volunteers/PlannerHeader.jsx');
  const cases = [
    [null, '#/home', 'my-week'],
    [{ admin: true }, '#/lpcadmin', 'my-week'],
    [{ manage: ['ministry'] }, '#/volunteers?view=pastoral', 'pastoral'],
    [{ manage: ['service'] }, '#/volunteers?view=choir', 'choir'],
    [{ manage: ['ministry', 'service'] }, '#/volunteers?view=pastoral', 'pastoral'],
    [{ manage: [] }, '#/volunteers?view=my-week', 'my-week'],
  ];
  for (const [actor, href, view] of cases) {
    assert.equal(landing(actor).href, href);
    assert.equal(landing(actor).view, view);
    const html = await renderPlanner(h(LandingNavigation, { actor, onLanding: () => {} }));
    assert(html.includes(`href="${href}"`));
    if (!actor || actor.admin) continue;
    // Inside the planner the link switches view in place and clears any viewed person.
    assert.deepEqual(landingView(actor), { tab: view, kind: view === 'pastoral' ? 'ministry' : 'service', viewedMemberId: null });
  }
});

test('User management previews only the selected profile, filters access groups and opens its editor', async () => {
  const members = [
    { id: 'z', name: 'Zoe Example', username: 'zoe', active: true, manage: ['service'], teams: [], branches: ['Main Church'], skills: [] },
    { id: 'a', name: 'Alex Example', username: 'alex', active: false, teams: [], branches: [], skills: [] },
  ];
  const { default: MembersView, SelectedUser } = await loadModule('/src/components/volunteers/MembersView.jsx');
  const model = createPlannerModel({ state: { actor: { admin: true }, members, sessions: [], pendingAccounts: [] }, tab: 'members' });
  const html = await renderPlanner(h(MembersView, { emailEnabled: true }), { model });
  assert(html.includes('Select existing user')); assert(html.includes('Add new user')); assert(html.includes('Access group'));
  assert(html.includes('Schedulers (1)')); assert(html.includes('Inactive people (1)'));
  assert(!html.includes('<table')); assert(!html.includes('name="skills"')); assert(!html.includes('name="manage"'));
  assert(html.includes('data-user-select'));
  assert.deepEqual(memberChoices(members, 'ALEX').map(choice => choice[0]), ['a']);
  assert.equal(memberChoices(members, 'nobody').length, 0);
  assert.deepEqual(memberChoices(members).map(choice => choice[0]), ['a', 'z']);
  assert.deepEqual(memberChoices(members, '', 'scheduler').map(choice => choice[0]), ['z']);
  // Nothing is shown or editable until a person is chosen; then only that person.
  assert(html.includes('Choose a person to preview')); assert(!html.includes('vs-selected-user-facts'));
  const empty = await renderPlanner(h(SelectedUser, {}), { model });
  assert(empty.includes('disabled=""'));
  const preview = await renderPlanner(h(SelectedUser, { member: members[0] }), { model });
  assert(preview.includes('Zoe Example')); assert(preview.includes('Choir &amp; media scheduler')); assert(!preview.includes('Alex Example'));
  assert(!preview.includes('disabled=""'));
});
