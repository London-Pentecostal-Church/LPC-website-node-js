import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { closeModules, h, loadModule } from './react-test-utils.mjs';
import { branchVisitGaps, filterAdminTools, filterMedia, matchingMediaReferences, pageWindow, pastorProfileGaps, publicationChecks, savedMediaReferences } from '../src/lib/admin.js';

after(closeModules);
const render = async (element, value = {}) => {
  const { SiteDataContext } = await loadModule('/src/context/siteDataContext.js');
  return renderToStaticMarkup(h(SiteDataContext.Provider, { value }, h(MemoryRouter, null, element)));
};

test('Publication checks need only branch facts, pastor content and newsletter text', () => {
  const checks = publicationChecks(
    [{ name: 'Ready', address: 'Road', services: 'Sunday' }, { name: 'Missing', address: ' ' }],
    [{ name: 'Ready', image: 'image.jpg', intro: 'Hello' }, { name: 'Missing', image: 'image.jpg', intro: '' }],
    { title: 'News', body: 'Update', image: '' },
  );
  assert.deepEqual(checks.map((check) => check.missing), [['Missing'], ['Missing'], []]);
  assert.deepEqual(pastorProfileGaps({ name: 'Pastor', role: 'Associate', image: 'photo.jpg', intro: ' ' }), ['Introduction']);
  assert.deepEqual(branchVisitGaps({ address: 'Road' }), ['Service times']);
});

test('Admin tools are found by any of their words, and every tool has a page', async () => {
  const paths = (query) => filterAdminTools(query).flatMap((group) => group.tools.map(([path]) => path));
  assert.equal(paths('').length, 9); assert.deepEqual(paths('service times'), ['branches']);
  assert.deepEqual(paths('ROTA excel'), ['volunteers']); assert.deepEqual(paths('nothing here'), []);
  const { readFile } = await import('node:fs/promises');
  const routes = await readFile(new URL('../src/routes.jsx', import.meta.url), 'utf8');
  for (const path of paths('')) assert(routes.includes(`lpcadmin/${path}"`) || routes.includes(`/${path}\``), path);
});

test('Media search matches every word and separates uploads, unprotected and unused files', () => {
  const files = [{ name: 'Church Sunday.jpg', source: 'upload', protected: true }, { name: 'Church youth.png', source: 'packaged', protected: false, deletable: true }];
  const names = (...args) => filterMedia(files, ...args).map((file) => file.name);
  assert.deepEqual(names('CHURCH sunday'), ['Church Sunday.jpg']); assert.deepEqual(names('', 'upload'), ['Church Sunday.jpg']);
  assert.deepEqual(names('', 'unprotected'), ['Church youth.png']); assert.deepEqual(names('', 'unused'), ['Church youth.png']);
  assert.deepEqual(names('no match'), []);
  const items = Array.from({ length: 30 }, (_, index) => index);
  assert.deepEqual(pageWindow(items, 99), { index: 2, pages: 3, start: 24, items: items.slice(24) });
  assert.equal(pageWindow([], 4).index, 0);
});

test('Media references match encoded paths, list each place once and tell files apart', () => {
  const entries = [
    { path: './assets/images/family photo.jpg', label: 'Home', to: '/home' }, { path: '/assets/images/family%20photo.jpg', label: 'Home', to: '/home' },
    { path: '/assets/images/family photo.jpg', label: 'Newsletter', to: '/news' }, { path: '/uploads/family photo.jpg', label: 'Other', to: '/other' },
  ];
  assert.deepEqual(matchingMediaReferences('/assets/images/family%20photo.jpg?cache=1', entries).map((entry) => entry.label), ['Home', 'Newsletter']);
  assert.equal(matchingMediaReferences('', entries).length, 0);
  const uses = savedMediaReferences('/a.jpg', {
    homeHero: { poster: '/a.jpg' }, heroDefaults: { about: { desktopImage: '/b.jpg' } }, getHero: () => ({ desktopImage: '/a.jpg' }), heroLabel: () => 'About',
    branchCards: [{ name: 'Harlow', logo: '/a.jpg' }], pastors: [{ id: 'p', name: 'Pr Ann', image: '/a.jpg' }], newsletter: { image: '/a.jpg' }, pageImages: { '/about': { '/x.jpg': '/a.jpg' } },
  });
  assert.equal(uses.length, 6);
});

test('Hero preview uses the chosen device and is only a link in the list', async () => {
  const { HeroPreviewTile } = await loadModule('/src/components/admin/HeroPreviewTile.jsx');
  const config = { desktopImage: 'wide.jpg', mobileImage: 'phone.jpg', desktopFit: 'cover', mobileFit: 'contain', desktopFocal: 'left', mobileFocal: 'right', desktopScale: '1', mobileScale: '1.3' };
  const tile = (props) => render(h(HeroPreviewTile, { heroKey: 'about', label: 'About', config, ...props }));
  const phone = await tile({ large: true, device: 'phone' });
  assert(phone.includes('phone.jpg') && !phone.includes('wide.jpg')); assert(phone.includes('--tile-fit:contain')); assert(phone.includes('--tile-scale:1.3')); assert(!phone.includes('<a '));
  const desktop = await tile({ large: true });
  assert(desktop.includes('wide.jpg') && !desktop.includes('phone.jpg')); assert((await tile({})).includes('href="/lpcadmin/hero/about"'));
});

test('Branch visitor preview escapes draft details and holds no links', async () => {
  const { BranchVisitorPreview } = await loadModule('/src/pages/admin/BranchAdminPage.jsx');
  const html = await render(h(BranchVisitorPreview, { branch: { name: '<script>Church</script>', address: 'Road\nTown', color: '#123456' } }));
  assert(html.includes('&lt;script&gt;Church')); assert(html.includes('Road\nTown')); assert(html.includes('Service times to confirm')); assert(!html.includes('href='));
});
