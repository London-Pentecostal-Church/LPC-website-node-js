import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { closeModules, h, loadModule } from './react-test-utils.mjs';
import { newsletterFromForm, newsletterReview, resolveNewsletter, sameNewsletter } from '../src/lib/newsletter.js';

after(closeModules);

async function render(path, name, props, value = {}) {
  const { SiteDataContext } = await loadModule('/src/context/siteDataContext.js');
  const module = await loadModule(path);
  return renderToStaticMarkup(h(SiteDataContext.Provider, { value }, h(MemoryRouter, null, h(module[name], props))));
}
const section = (saved) =>
  render('/src/components/sections/NewsletterSection.jsx', 'default', {}, { newsletter: resolveNewsletter(saved) });

test('Newsletter keeps published text, drops the old stock wording and has no empty image', async () => {
  const html = await section({ kicker: "Pastor's Thought", title: 'A word of encouragement for this week.', body: 'Existing news\nSecond line', ctaText: 'Watch Sermons', ctaHref: '#/watch' });
  assert(html.includes('News &amp; updates from LPC')); assert(html.includes('Existing news\nSecond line'));
  assert(!html.includes('<img')); assert(!html.includes('Watch Sermons')); assert(!html.includes('Pastor&#x27;s Thought'));
});

test('Newsletter shows the optional image and link, escapes text and hides when empty', async () => {
  const html = await section({ title: 'Church news', body: '<script>unsafe</script>', image: './assets/images/news.jpg', imageAlt: 'Church family', ctaText: 'Read more', ctaHref: '#/contact' });
  assert(html.includes('alt="Church family"')); assert(html.includes('&lt;script&gt;unsafe')); assert(!html.includes('<script>'));
  assert(html.includes('#/contact'));
  assert.equal(await section({}), '');
});

test('Newsletter preview escapes drafts and supports text-only announcements', async () => {
  const preview = (draft) => render('/src/components/admin/NewsletterForm.jsx', 'NewsletterDraftPreview', { draft });
  const html = await preview({ title: '<script>title</script>', body: 'News', image: './news.jpg', imageAlt: 'News poster' });
  assert(html.includes('&lt;script&gt;title')); assert(html.includes('alt="News poster"'));
  assert(!(await preview({ title: 'News', body: 'Text only' })).includes('<img'));
});

test('Newsletter checks separate required text and paired links from a suggested image description', () => {
  const result = newsletterReview({ title: 'News', body: 'A short update', image: 'poster.jpg', imageAlt: '', ctaText: 'Read more', ctaHref: '' });
  assert.equal(result.words, 3); assert.equal(result.checks.find((check) => check.label.includes('paired')).ok, false);
  assert.equal(result.checks.find((check) => check.optional).ok, false);
  assert(newsletterReview({ title: 'News', body: 'Text only' }).checks.every((check) => check.ok));
});

test('A saved newsletter is trimmed, keeps optional fields empty and matches its draft', () => {
  const saved = newsletterFromForm({ title: ' Update ', body: 'News for all', image: '' });
  assert.equal(saved.title, 'Update'); assert.equal(saved.image, ''); assert.equal(saved.ctaText, '');
  assert(sameNewsletter(saved, { ...saved, title: 'Update ' })); assert(!sameNewsletter(saved, { ...saved, title: 'Changed' }));
});
