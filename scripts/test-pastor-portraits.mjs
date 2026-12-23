import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { closeModules, h, loadModule } from './react-test-utils.mjs';
import { PASTORS_BANNER, heroDefault } from '../src/config/site.js';
import { usesPastorPortraits } from '../src/lib/heroes.js';
import { pastorsFromConfig } from '../src/lib/pastors.js';

after(closeModules);
const people = {
  a: { name: 'Pr Ann Example', role: 'Associate Pastor', image: './ann.png' },
  b: { name: 'Pr Ben Example', role: 'Associate Pastor', image: '' },
};

test('The pastors hero follows the saved list when someone is added or removed', async () => {
  const { SiteDataContext } = await loadModule('/src/context/siteDataContext.js');
  const { default: SubHero } = await loadModule('/src/components/sections/SubHero.jsx');
  const render = (config, hero = heroDefault(PASTORS_BANNER)) => renderToStaticMarkup(
    h(SiteDataContext.Provider, { value: { pastors: pastorsFromConfig({ people: config }), getHero: () => hero } },
      h(MemoryRouter, null, h(SubHero, { pageKey: 'pastors', label: 'Team', title: 'Team', copy: '' }))),
  );
  const both = await render(people);
  assert.equal(both.match(/data-pastor=/g).length, 3);
  assert(both.includes('./ann.png')); assert(both.includes('href="/pastors/a"')); assert(both.includes('>PB</b>')); assert(!both.includes(PASTORS_BANNER));
  const { a, ...rest } = people;
  const removed = await render(rest);
  assert.equal(removed.match(/data-pastor=/g).length, 2); assert(!removed.includes('./ann.png'));
  const custom = await render(people, heroDefault('/uploads/team.jpg'));
  assert(custom.includes('/uploads/team.jpg')); assert(!custom.includes('data-pastor='));
});

test('Portrait rows stay balanced and the senior pastor stays in the middle of the first', async () => {
  const { balancedRow, centreFirst } = await loadModule('/src/components/media/PastorCollage.jsx');
  const rows = Object.fromEntries([1, 6, 7, 9, 10, 11].map((count) => [count, balancedRow(count, [3, 4, 5, 6])]));
  assert.deepEqual(rows, { 1: 1, 6: 6, 7: 4, 9: 5, 10: 5, 11: 6 });
  for (let count = 1; count <= 30; count++) {
    const row = balancedRow(count, [3, 4, 5, 6]), last = count % row || row;
    assert(last > 1 || count === 1, `${count} people leave one alone`);
    assert(balancedRow(count, [2, 3]) >= 1);
  }
  assert.deepEqual(centreFirst(['lead', 1, 2, 3, 4, 5, 6, 7, 8], 5), [1, 2, 'lead', 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(centreFirst(['lead', 1], 2), ['lead', 1]);
  assert.deepEqual(centreFirst([], 1), []);
});

test('Only the untouched pastors hero uses live portraits', () => {
  assert(usesPastorPortraits('pastors', heroDefault(PASTORS_BANNER)));
  assert(!usesPastorPortraits('about', heroDefault(PASTORS_BANNER)));
  assert(!usesPastorPortraits('pastors', { ...heroDefault(PASTORS_BANNER), video: '/v.mp4' }));
});
