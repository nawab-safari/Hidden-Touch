import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
const productionOrigin = 'https://hidden-touch.vercel.app';
const redirects = async () => (await read('public/_redirects')).trim().split('\n').map((line) => line.split(/\s+/));

test('Netlify rules expose prerendered routes and preserve a real 404 fallback', async () => {
  const rules = await redirects();
  for (const route of ['/briefing','/specimens','/archive','/archive/categorized','/archive/uncategorized','/safety','/credits','/quiz']) assert.deepEqual(rules.find(([from]) => from === route), [route,`${route}/index.html`,'200']);
  for (let index = 1; index <= 12; index++) {
    const id = String(index).padStart(3,'0');
    assert.deepEqual(rules.find(([from]) => from === `/specimens/${id}`), [`/specimens/${id}`,`/specimens/${id}/index.html`,'200']);
    assert.deepEqual(rules.find(([from]) => from === `/specimens/${index}`), [`/specimens/${index}`,`/specimens/${id}`,'301']);
  }
  assert.deepEqual(rules.find(([from]) => from === '/archive/page/:page'), ['/archive/page/:page','/archive/page/index.html','200']);
  assert.deepEqual(rules.find(([from]) => from === '/archive/categorized/page/:page'), ['/archive/categorized/page/:page','/archive/categorized/page/index.html','200']);
  assert.deepEqual(rules.find(([from]) => from === '/archive/uncategorized/page/:page'), ['/archive/uncategorized/page/:page','/archive/uncategorized/page/index.html','200']);
  assert.deepEqual(rules.at(-1), ['/*','/404.html','404']);
  assert.equal(rules.some(([from]) => from === '/specimens/*' || from === '/archive/*'), false);
  const config = await read('netlify.toml');
  const sections = [...config.matchAll(/\[\[redirects\]\]\s+from = "([^"]+)"\s+to = "([^"]+)"\s+status = (\d+)/g)].map(([,from,to,status]) => [from,to,status]);
  assert.deepEqual(sections,rules);
});

test('HTML preloads self-hosted fonts and exposes absolute-build social metadata', async () => {
  const html = await read('index.html');
  for (const font of ['space-grotesk','bebas-neue','jetbrains-mono']) {
    assert.match(html,new RegExp(`rel="preload" as="font" href="/assets/fonts/${font}-latin\\.woff2"`));
    assert.ok((await read(`public/assets/licenses/${font}-OFL.txt`)).includes('SIL OPEN FONT LICENSE'));
  }
  assert.match(html,/property="og:image:width" content="1200"/);
  assert.match(html,/property="og:image:height" content="630"/);
  assert.match(html,/name="twitter:card" content="summary_large_image"/);
  assert.match(html,/name="twitter:image" content="\/og-image\.jpg"/);
  assert.ok(html.includes(`<link rel="canonical" href="${productionOrigin}/" />`));
  assert.ok(html.includes(`<meta property="og:url" content="${productionOrigin}/" />`));
  assert.match(html,/rel="preload" as="image" fetchpriority="high"/);
});

test('published credits match the source and sitemap excludes unknown routes', async () => {
  assert.equal(await read('public/assets/CREDITS.md'),await read('assets/CREDITS.md'));
  const sitemap = await read('public/sitemap.xml');
  assert.match(sitemap,/\/specimens\/012<\/loc>/);
  assert.match(sitemap,/\/quiz<\/loc>/);
  assert.doesNotMatch(sitemap,/\/missing|\/specimens\/013|\/archive\/page/);
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(locations.length,21);
  assert.equal(new Set(locations).size,locations.length);
  assert.ok(locations.every((location) => location.startsWith(`${productionOrigin}/`)));
  assert.ok(!sitemap.includes('the-descent.example.invalid'));
  assert.match(sitemap,/xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
  assert.equal([...sitemap.matchAll(/<image:image>/g)].length,13);
  const robots = await read('public/robots.txt');
  assert.match(robots,/User-agent: \*/);
  assert.match(robots,/Allow: \//);
  assert.ok(robots.includes(`Sitemap: ${productionOrigin}/sitemap.xml`));
  assert.ok(!robots.includes('the-descent.example.invalid'));
  assert.doesNotMatch(robots,/Disallow: \/archive/);
});
