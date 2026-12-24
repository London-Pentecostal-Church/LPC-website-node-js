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

test('The portrait wall has a place for everyone beside the senior pastor', async () => {
  const { collageLayout } = await loadModule('/src/components/media/PastorCollage.jsx');
  const size = (count) => { const { columns, rows } = collageLayout(count); return [columns, rows]; };
  assert.deepEqual([0, 1, 2, 8, 9, 10, 11].map(size), [[1, 1], [2, 1], [2, 2], [5, 2], [6, 2], [6, 2], [5, 3]]);
  for (let count = 0; count <= 30; count++) {
    const { columns, rows, places } = collageLayout(count);
    assert(columns <= 6);
    assert.equal(new Set(places.map(({ column, row }) => `${column}-${row}`)).size, count);
    assert(places.every(({ column, row }) => column >= 2 && column <= columns && row >= 1 && row <= rows));
  }
});

test('Only the untouched pastors hero uses live portraits', () => {
  assert(usesPastorPortraits('pastors', heroDefault(PASTORS_BANNER)));
  assert(!usesPastorPortraits('about', heroDefault(PASTORS_BANNER)));
  assert(!usesPastorPortraits('pastors', { ...heroDefault(PASTORS_BANNER), video: '/v.mp4' }));
});
