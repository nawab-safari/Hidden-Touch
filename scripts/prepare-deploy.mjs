import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadEnv } from 'vite';
import { isReservedSiteOrigin, normalizeSiteOrigin, PLACEHOLDER_ORIGIN } from '../src/seo.js';

const env = loadEnv('production', process.cwd(), 'VITE_');
const value = env.VITE_SITE_URL || '';
let url;
try {
  url = new URL(value);
} catch {
  throw new Error('Set VITE_SITE_URL to the real HTTPS deployment origin; reserved placeholders are not deployable.');
}
const origin = normalizeSiteOrigin(value);
const noindex = env.VITE_NO_INDEX === 'true';
if (url.protocol !== 'https:' || isReservedSiteOrigin(origin)) throw new Error('Set VITE_SITE_URL to the real HTTPS deployment origin; reserved placeholders are not deployable.');

const [sitemap, robots, notFound] = await Promise.all([
  readFile('dist/sitemap.xml', 'utf8'),
  readFile('dist/robots.txt', 'utf8'),
  readFile('dist/404.html', 'utf8'),
]);
if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) throw new Error('dist/robots.txt does not reference the configured sitemap origin.');
if (robots.includes(PLACEHOLDER_ORIGIN) || sitemap.includes(PLACEHOLDER_ORIGIN)) throw new Error('The crawler files still contain the reserved placeholder origin.');
if (!notFound.includes('content="noindex,nofollow"')) throw new Error('dist/404.html must be noindex,nofollow.');

const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (!noindex && locations.length === 0) throw new Error('The production sitemap has no indexable URLs.');
if (noindex && !/^Disallow: \/$/m.test(robots)) throw new Error('Staging robots.txt must disallow crawling.');
for (const location of locations) {
  const parsed = new URL(location);
  if (parsed.origin !== origin) throw new Error(`Sitemap URL has a different origin: ${location}`);
  const relative = parsed.pathname === '/' ? 'index.html' : path.join(parsed.pathname.slice(1), 'index.html');
  const destination = path.resolve('dist', relative);
  if (!destination.startsWith(`${path.resolve('dist')}${path.sep}`) && destination !== path.resolve('dist', 'index.html')) throw new Error(`Unsafe sitemap path: ${location}`);
  await access(destination);
}

if (noindex) {
  let headers = await readFile('dist/_headers', 'utf8');
  if (!headers.includes('X-Robots-Tag:')) headers = headers.replace('/*\n', '/*\n  X-Robots-Tag: noindex, nofollow\n');
  if (process.env.BASIC_AUTH_USER && process.env.BASIC_AUTH_PASSWORD && !headers.includes('Basic-Auth:')) headers = headers.replace('/*\n', `/*\n  Basic-Auth: ${process.env.BASIC_AUTH_USER}:${process.env.BASIC_AUTH_PASSWORD}\n`);
  if (!headers.includes('X-Robots-Tag: noindex, nofollow')) throw new Error('Could not add the staging X-Robots-Tag header.');
  await writeFile('dist/_headers', headers);
}
console.log(`Deployment artifacts prepared and validated for ${origin}.`);
