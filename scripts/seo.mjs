import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { publicRoutePaths, resolveRoute } from '../src/routes.js';
import { getSeoMetadata, isReservedSiteOrigin, normalizeSiteOrigin, PLACEHOLDER_ORIGIN } from '../src/seo.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const env = loadEnv('production', root, 'VITE_');
const value = env.VITE_SITE_URL || PLACEHOLDER_ORIGIN;
const origin = normalizeSiteOrigin(value);
const noindex = env.VITE_NO_INDEX === 'true';
const specimens = JSON.parse(await readFile(path.join(root, 'specimens.json'), 'utf8'));
const routes = publicRoutePaths(specimens).map((pathname) => {
  const route = resolveRoute(pathname);
  return getSeoMetadata(route, specimens, { pathname, noindex });
});
const xml = (text) => String(text).replace(/[<>&'"]/g, (character) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[character]));
const indexableRoutes = routes.filter((route) => route.robots === 'index,follow');

function imageForRoute(route) {
  if (route.name === 'home') return { path: '/assets/img/env/hero-tunnel.webp', title: 'THE DESCENT tunnel', caption: 'A dark fictional tunnel lit by red and teal light' };
  if (route.name === 'specimen' && route.specimen?.image) return { path: route.specimen.image, title: route.specimen.name, caption: route.specimen.imageAlt };
  return null;
}

function urlEntry(route) {
  const location = xml(new URL(route.path, origin).href);
  const image = imageForRoute(route);
  const imageXml = image ? `\n    <image:image><image:loc>${xml(new URL(image.path, origin).href)}</image:loc><image:title>${xml(image.title)}</image:title><image:caption>${xml(image.caption)}</image:caption></image:image>` : '';
  return `  <url><loc>${location}</loc>${imageXml}</url>`;
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${indexableRoutes.map(urlEntry).join('\n')}\n</urlset>\n`;
const robots = noindex
  ? `User-agent: *\nDisallow: /\nSitemap: ${origin}/sitemap.xml\n`
  : `# Search engines may crawl every public route. Pagination is noindex,follow and excluded from the sitemap.\nUser-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
const outputs = new Map([
  ['public/sitemap.xml', sitemap],
  ['public/robots.txt', robots],
]);

if (check) {
  for (const [file, expected] of outputs) {
    const actual = await readFile(path.join(root, file), 'utf8').catch(() => null);
    if (actual !== expected) throw new Error(`${file} is out of date. Run npm run seo with the same VITE_SITE_URL and VITE_NO_INDEX values.`);
  }
  console.log(`SEO files are current for ${origin}.`);
} else {
  await mkdir(path.join(root, 'public'), { recursive: true });
  for (const [file, contents] of outputs) await writeFile(path.join(root, file), contents, 'utf8');
  console.log(`SEO files generated for ${origin} (${indexableRoutes.length} indexable routes)${isReservedSiteOrigin(origin) ? ' (reserved placeholder; set VITE_SITE_URL before public deployment)' : ''}.`);
}
