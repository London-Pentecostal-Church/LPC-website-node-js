import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseServiceLines, branchVideoChoice, toBranchCards, watchGroups } from '../src/lib/branches.js';
import { pickVideo, videosFromPage } from '../worker/youtube.mjs';
import { pageTitle } from '../src/lib/pageTitle.js';

test('Branch text pasted with headings is shown and mapped without them', () => {
  const [card] = toBranchCards({ branches: { a: { name: 'A', address: '📍 Location:\nExample Hall\nAB1 2CD', services: '🕊️ Service & Meeting Times:\nSunday – 4:30 PM' } } });
  assert.equal(card.address, 'Example Hall\nAB1 2CD');
  assert.equal(card.services, 'Sunday – 4:30 PM');
});

test('Service lines keep time ranges and notes whole', () => {
  const lines = parseServiceLines('Sunday School – Every Sunday at 11:00 AM - 12:00 PM\n\nEvery Monday from 7:30 PM – 9:00 PM\nFood for those in need – all are welcome\nLife Group:');
  assert.deepEqual(lines, [
    { service: 'Sunday School', time: 'Every Sunday at 11:00 AM - 12:00 PM' },
    { service: 'Every Monday from 7:30 PM – 9:00 PM', time: '' },
    { service: 'Food for those in need – all are welcome', time: '' },
    { service: 'Life Group:', time: '' },
  ]);
});

test('Each page names itself and the front door opens the home page', async () => {
  const data = { branchCards: [{ slug: 'x', churchName: 'X Church' }], pastors: [{ id: 'p-1', name: 'Pr Example' }] };
  assert.equal(pageTitle('/home', data), 'London Pentecostal Church');
  assert.equal(pageTitle('/watch/', data), 'Watch online | London Pentecostal Church');
  assert.equal(pageTitle('/branches/x', data), 'X Church');
  assert.equal(pageTitle('/pastors/p-1', data), 'Pr Example | London Pentecostal Church');
  assert.match(pageTitle('/nowhere', data), /^Page not found/);
  assert(!(await readFile(new URL('../index.html', import.meta.url), 'utf8')).includes('location.hash'));
});

test('Watch page puts branches with a video first and moves one up once a link is saved', () => {
  const branches = { harlow: { name: 'Harlow', youtubeUrl: '' }, basildon: { name: 'Basildon', youtubeUrl: 'https://www.youtube.com/@Example' }, fresh: { name: 'New' } };
  const names = () => Object.values(watchGroups(toBranchCards({ branches }))).map((group) => group.map((branch) => branch.name));
  assert.deepEqual(names(), [['Basildon'], ['Harlow', 'New']]);
  branches.harlow.youtubeUrl = 'https://www.youtube.com/@Harlow';
  branches.fresh.videoUrl = 'https://youtu.be/abcdefghijk';
  assert.deepEqual(names(), [['Harlow', 'Basildon', 'New'], []]);
});

test('A saved video is fixed, a blank box follows the channel, and a channel address is refused', () => {
  const youtubeUrl = 'https://www.youtube.com/@Example';
  assert.equal(branchVideoChoice({ youtubeUrl, videoUrl: 'https://youtu.be/abcdefghijk?si=x' }), 'fixed');
  assert.equal(branchVideoChoice({ youtubeUrl, videoUrl: ' ' }), 'latest');
  assert.equal(branchVideoChoice({}), 'none');
  assert.equal(branchVideoChoice({ youtubeUrl, videoUrl: youtubeUrl + '/streams' }), 'channel');
  assert.equal(branchVideoChoice({ videoUrl: 'https://example.com/x' }), 'invalid');
});

test('The channel lookup finds a live stream anywhere in the list and never picks a scheduled one', () => {
  const item = (id, badge) => ({ lockupViewModel: { contentId: id, contentType: 'LOCKUP_CONTENT_TYPE_VIDEO', contentImage: { thumbnailViewModel: { overlays: [{ thumbnailBottomOverlayViewModel: { badges: [{ thumbnailBadgeViewModel: badge }] } }] } } } });
  const page = (...items) => videosFromPage('var ytInitialData = ' + JSON.stringify({ items }) + ';</script>');
  const soon = item('scheduled01', { text: 'Upcoming', badgeStyle: 'THUMBNAIL_OVERLAY_BADGE_STYLE_DEFAULT' });
  const live = item('livestream1', { icon: { sources: [{ clientResource: { imageName: 'LIVE' } }] } });
  const past = item('lastservice', { text: '1:20:00', badgeStyle: 'THUMBNAIL_OVERLAY_BADGE_STYLE_DEFAULT' });
  assert.equal(pickVideo(page(soon, live, past), true).id, 'livestream1');
  assert.equal(pickVideo(page(soon, past), true), null);
  assert.equal(pickVideo(page(soon, past), false).id, 'lastservice');
  assert.equal(pickVideo(page(soon), false), null);
});
