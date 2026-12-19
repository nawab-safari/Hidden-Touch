import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { archivePage, briefingPage, creditsPage, escapeHtml, homePage, notFoundPage, safetyPage, specimenPage, specimensPage } from '../src/pages.js';
import { quizPage } from '../src/quiz.js';
import { canonicalPath, publicRoutePaths, resolveRoute } from '../src/routes.js';
import { absoluteUrl, getSeoMetadata, getStructuredData, serializeStructuredData } from '../src/seo.js';

const defaultImageAlt = 'A dark fictional tunnel lit by red and teal light';
const archivePageSize = 12;
const archiveNumber = new Intl.NumberFormat('en-US');
const archiveRiskLabels = { high: 'High risk', suspicious: 'Suspicious', unverified: 'Unverified', safe: 'Verified safe' };

function renderArchivePage(route, archive) {
  let html = archivePage(route.source);
  if (!archive?.entries) return html;
  const entries = archive.entries.filter((entry) => route.source === 'all' || entry.kind === route.source);
  const visible = entries.slice(0, archivePageSize);
  const cards = visible.length ? visible.map((entry) => `<article class="link-card scanlines" data-risk="${escapeHtml(entry.risk)}" data-id="${escapeHtml(entry.id)}"><div class="link-card-top"><span class="link-sequence">LINK ${escapeHtml(entry.id)}</span><span class="risk-badge ${escapeHtml(entry.risk)}">${escapeHtml(archiveRiskLabels[entry.risk] || 'Unverified')}</span></div><h4>${escapeHtml(entry.title)}</h4><p class="link-address">${escapeHtml(entry.url)}</p><div class="link-card-bottom"><span class="link-category">${escapeHtml(entry.category)}</span></div></article>`).join('') : '<div class="link-empty"><strong>No signals found.</strong><p>No archive entries are available for this view.</p></div>';
  html = html.replace(/<div id="link-grid"([^>]*)><\/div>/, (_, attributes) => `<div id="link-grid"${attributes.replace('aria-busy="true"', 'aria-busy="false"')}>${cards}</div>`);
  const result = entries.length ? `Showing 1–${archiveNumber.format(visible.length)} of ${archiveNumber.format(entries.length)}` : 'Showing 0 of 0';
  html = html.replace(/(<span id="result-count"[^>]*>)[^<]*(<\/span>)/, (_, start, end) => `${start}${result}${end}`);
  html = html.replace(/(<span data-link-total>)[^<]*(<\/span>)/g, (_, start, end) => `${start}${archiveNumber.format(archive.entries.length)}${end}`);
  const totalPages = Math.max(1, Math.ceil(entries.length / archivePageSize));
  html = html.replace(/(<span id="page-status"[^>]*>)[^<]*(<\/span>)/, (_, start, end) => `${start}Page 1 of ${archiveNumber.format(totalPages)}${end}`);
  return html;
}

function hasAttribute(tag, name, value) {
  return tag.includes(`${name}="${value}"`) || tag.includes(`${name}='${value}'`);
}

function setAttribute(tag, name, value) {
  const escaped = escapeHtml(value);
  const pattern = new RegExp(`(\\s${name}\\s*=\\s*)("[^"]*"|'[^']*')`, 'i');
  if (pattern.test(tag)) return tag.replace(pattern, (_, prefix) => `${prefix}"${escaped}"`);
  const selfClosing = tag.endsWith('/>');
  const base = selfClosing ? tag.slice(0, -2) : tag.slice(0, -1);
  return `${base} ${name}="${escaped}"${selfClosing ? ' /' : ''}>`;
}

function updateTag(html, tagName, predicate, update) {
  return html.replace(new RegExp(`<${tagName}\\b[^>]*>`, 'gi'), (tag) => predicate(tag) ? update(tag) : tag);
}

function setMeta(html, attribute, name, value) {
  return updateTag(html, 'meta', (tag) => hasAttribute(tag, attribute, name), (tag) => setAttribute(tag, 'content', value));
}

function setCanonical(html, value) {
  return updateTag(html, 'link', (tag) => hasAttribute(tag, 'rel', 'canonical'), (tag) => setAttribute(tag, 'href', value));
}

function setStructuredData(html, value) {
  const pattern = /<script\b[^>]*\bid=["']structured-data["'][^>]*>[\s\S]*?<\/script>/i;
  const serialized = serializeStructuredData(value);
  if (!serialized) return html.replace(pattern, '');
  const script = `<script type="application/ld+json" id="structured-data">${serialized}</script>`;
  if (pattern.test(html)) return html.replace(pattern, script);
  return html.replace('</head>', `  ${script}\n  </head>`);
}

function pageForRoute(route, specimens, archive) {
  if (route.name === 'home') return homePage();
  if (route.name === 'briefing') return briefingPage();
  if (route.name === 'specimens') return specimensPage(specimens);
  if (route.name === 'specimen') {
    const index = specimens.findIndex((item) => item.id === route.id);
    return index < 0 ? notFoundPage() : specimenPage(specimens[index], index, specimens.length);
  }
  if (route.name === 'archive') return renderArchivePage(route, archive);
  if (route.name === 'safety') return safetyPage();
  if (route.name === 'credits') return creditsPage();
  if (route.name === 'quiz') return quizPage();
  return notFoundPage();
}

export function renderRoutePage(template, route, { specimens = [], archive = null, origin, noindex = false, pathname = canonicalPath(route), search = '' } = {}) {
  const metadata = getSeoMetadata(route, specimens, { pathname, search, noindex });
  const effectiveRoute = route.name === 'specimen' && !metadata.specimen ? { ...route, name: 'not-found' } : route;
  const canonical = absoluteUrl(metadata.path, origin);
  const image = absoluteUrl('/og-image.jpg', origin);
  const imageAlt = metadata.specimen?.imageAlt || defaultImageAlt;
  let html = template.replace(/<main\b([^>]*)>[\s\S]*?<\/main>/i, (_, attributes) => `<main${attributes}>${pageForRoute(effectiveRoute, specimens, archive)}</main>`);
  if (metadata.name !== 'home') html = updateTag(html, 'link', (tag) => hasAttribute(tag, 'rel', 'preload') && hasAttribute(tag, 'as', 'image'), () => '');
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(metadata.title)}</title>`);
  html = setMeta(html, 'name', 'description', metadata.description);
  html = setMeta(html, 'name', 'robots', metadata.robots);
  html = setMeta(html, 'property', 'og:type', metadata.type);
  html = setMeta(html, 'property', 'og:title', metadata.title);
  html = setMeta(html, 'property', 'og:description', metadata.description);
  html = setMeta(html, 'property', 'og:url', canonical);
  html = setMeta(html, 'property', 'og:image', image);
  html = setMeta(html, 'property', 'og:image:alt', imageAlt);
  html = setMeta(html, 'name', 'twitter:title', metadata.title);
  html = setMeta(html, 'name', 'twitter:description', metadata.description);
  html = setMeta(html, 'name', 'twitter:image', image);
  html = setMeta(html, 'name', 'twitter:image:alt', imageAlt);
  html = setCanonical(html, canonical);
  html = setStructuredData(html, getStructuredData(effectiveRoute, specimens, origin, metadata));
  return html;
}

async function writeDocument(distDir, relative, html) {
  const destination = path.resolve(distDir, relative);
  if (!destination.startsWith(`${path.resolve(distDir)}${path.sep}`) && destination !== path.resolve(distDir, 'index.html')) throw new Error(`Unsafe prerender path: ${relative}`);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, html, 'utf8');
}

const paginationDocuments = [
  ['/archive/page/2', 'archive/page/index.html'],
  ['/archive/categorized/page/2', 'archive/categorized/page/index.html'],
  ['/archive/uncategorized/page/2', 'archive/uncategorized/page/index.html'],
];

export async function prerenderSite({ distDir, template, specimens, archive = null, origin, noindex = false }) {
  const paths = publicRoutePaths(specimens);
  for (const pathname of paths) {
    const route = resolveRoute(pathname);
    const html = renderRoutePage(template, route, { specimens, archive, origin, noindex, pathname });
    const relative = pathname === '/' ? 'index.html' : path.join(pathname.slice(1), 'index.html');
    await writeDocument(distDir, relative, html);
  }
  for (const [pathname, relative] of paginationDocuments) {
    const html = renderRoutePage(template, resolveRoute(pathname), { specimens, archive, origin, noindex, pathname });
    await writeDocument(distDir, relative, html);
  }
  const notFound = renderRoutePage(template, { name: 'not-found', nav: 'home' }, { specimens, origin, noindex, pathname: '/404.html' });
  await writeDocument(distDir, '404.html', notFound);
  return paths;
}
