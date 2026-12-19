import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderRoutePage } from '../scripts/prerender.mjs';
import { resolveRoute } from '../src/routes.js';
import { getSeoMetadata, isReservedSiteOrigin, normalizeSiteOrigin, serializeStructuredData } from '../src/seo.js';

const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const specimens = JSON.parse(await readFile(new URL('../specimens.json', import.meta.url), 'utf8'));
const origin = 'https://training.test';
const render = (pathname, options = {}) => renderRoutePage(template, resolveRoute(pathname), { specimens, origin, pathname, ...options });
const structuredData = (html) => JSON.parse(html.match(/<script type="application\/ld\+json" id="structured-data">([\s\S]*?)<\/script>/)?.[1] || 'null');

test('specimen prerender has unique content, canonical metadata, and JSON-LD', () => {
  const html = render('/specimens/001');
  assert.match(html, /<title>Mirror Gate — THE DESCENT<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/training\.test\/specimens\/001"/);
  assert.match(html, /<h1>Mirror Gate<span>\.<\/span><\/h1>/);
  assert.doesNotMatch(html, /INITIALIZING THE DESCENT/);
  const data = structuredData(html);
  assert.ok(data['@graph'].some((item) => item['@type'] === 'WebPage' && item.url === 'https://training.test/specimens/001'));
  assert.ok(data['@graph'].some((item) => item['@type'] === 'BreadcrumbList'));
});

test('specimen index exposes a visible ItemList and no pagination URLs', () => {
  const html = render('/specimens');
  const data = structuredData(html);
  const list = data['@graph'].find((item) => item['@type'] === 'ItemList');
  assert.equal(list.numberOfItems, 12);
  assert.equal(list.itemListElement.length, 12);
  assert.equal(list.itemListElement[11].url, 'https://training.test/specimens/012');
});

test('archive pagination is canonical to its source and marked noindex,follow', () => {
  const pathname = '/archive/categorized/page/2';
  const route = resolveRoute(pathname);
  const metadata = getSeoMetadata(route, specimens, { pathname });
  assert.equal(metadata.path, '/archive/categorized');
  assert.equal(metadata.robots, 'noindex,follow');
  const html = render(pathname);
  assert.match(html, /<meta name="robots" content="noindex,follow"/);
  assert.match(html, /rel="canonical" href="https:\/\/training\.test\/archive\/categorized"/);
});

test('unknown and staging pages are noindex and unknown pages omit structured data', () => {
  const missing = render('/missing');
  assert.match(missing, /<meta name="robots" content="noindex,nofollow"/);
  assert.doesNotMatch(missing, /id="structured-data"/);
  assert.match(missing, /rel="canonical" href="https:\/\/training\.test\/missing"/);
  const staging = render('/', { noindex: true });
  assert.match(staging, /<meta name="robots" content="noindex,nofollow"/);
});

test('archive prerender includes readable text cards without outbound links', () => {
  const archive = { entries: [{ id: '001', title: 'A <training> & reference', url: 'https://unverified.example/path?a=1&b=2', category: 'Test category', risk: 'suspicious', kind: 'categorized' }] };
  const html = render('/archive/categorized', { archive });
  assert.match(html, /A &lt;training&gt; &amp; reference/);
  assert.match(html, /https:\/\/unverified\.example\/path\?a=1&amp;b=2/);
  assert.doesNotMatch(html, /href="https:\/\/unverified\.example/);
  assert.match(html, /id="link-grid"[^>]*aria-busy="false"/);
  assert.match(html, /Showing 1–1 of 1/);
});

test('site origins are normalized and unsafe URL components are rejected', () => {
  assert.equal(normalizeSiteOrigin('https://example.com/'), 'https://example.com');
  assert.throws(() => normalizeSiteOrigin('https://example.com/path'), /origin/);
  assert.throws(() => normalizeSiteOrigin('https://user:pass@example.com'), /origin/);
  assert.throws(() => normalizeSiteOrigin('not a URL'), /origin/);
  assert.equal(isReservedSiteOrigin('https://the-descent.example.invalid'), true);
  assert.equal(isReservedSiteOrigin('https://seo-validation.test'), true);
  assert.equal(isReservedSiteOrigin(origin), true);
});

test('JSON-LD serialization escapes markup-significant characters', () => {
  const serialized = serializeStructuredData({ value: '<script>&' });
  assert.doesNotMatch(serialized, /<script/);
  assert.match(serialized, /\\u003cscript\\u003e\\u0026/);
});
