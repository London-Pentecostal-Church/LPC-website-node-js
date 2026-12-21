import assert from 'node:assert/strict';
import { branchTheme, findBranchForRoute, getBranchMedia, parseServiceLines, toBranchCards } from '../src/lib/branches.js';
import { getHeroDefaults, resolveHeroImage } from '../src/lib/heroes.js';

// A branch added in the admin gets its own route, colours, hero and footer details.
const config = { branches: { 'new-test': {
  churchName: 'New Church', name: 'New', color: '#123456', summary: 'New intro',
  services: 'Sunday - 09:00', address: 'New address', contact: 'Contact', image: './assets/images/new.jpg',
} } };
const cards = toBranchCards(config);
const branch = findBranchForRoute(cards, '/branches/new-test');
assert(branch, 'New branch route was not found');
assert.equal(findBranchForRoute(cards, '/branches/missing'), undefined);
assert.equal(branchTheme(branch).primary, '#123456');
assert.equal(branch.address, 'New address');
assert.deepEqual(parseServiceLines(branch.services), [{ service: 'Sunday', time: '09:00' }]);
const heroes = getHeroDefaults(cards);
assert.equal(resolveHeroImage('new-test', branch.image, heroes, {}).desktopImage, './assets/images/new.jpg');
assert.equal(getBranchMedia(branch).watchTitle, 'Watch New online');
console.log('PASS: new branch route uses saved colour, service times and address.');
