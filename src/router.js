import { homePage, briefingPage, specimensPage, specimenPage, archivePage, safetyPage, creditsPage, notFoundPage } from './pages.js';
import { initArchive, cleanupArchive } from './archive.js';
import { initSpecimens, cleanupSpecimens } from './specimens.js';
import { initQuiz, quizPage } from './quiz.js';
import { resolveRoute } from './routes.js';
import { absoluteUrl, getSeoMetadata, getStructuredData, normalizeSiteOrigin, serializeStructuredData } from './seo.js';

export { resolveRoute } from './routes.js';

let data = null;
let current = null;

function setActiveNav(name) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === name;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function browserOrigin() {
  const configured = import.meta.env.VITE_SITE_URL;
  return configured ? normalizeSiteOrigin(configured) : location.origin;
}

function metadataFor(route) {
  return getSeoMetadata(route, data?.specimens || [], {
    pathname: location.pathname,
    search: location.search,
    noindex: import.meta.env.VITE_NO_INDEX === 'true',
  });
}

function updateMetadata(route, metadata) {
  const base = browserOrigin();
  const canonical = absoluteUrl(metadata.path, base);
  const image = absoluteUrl('/og-image.jpg', base);
  const imageAlt = metadata.specimen?.imageAlt || 'A dark fictional tunnel lit by red and teal light';
  const meta = (selector, attribute, value) => {
    const node = document.querySelector(selector);
    if (node) node.setAttribute(attribute, value);
  };
  meta('meta[name="description"]', 'content', metadata.description);
  meta('meta[property="og:description"]', 'content', metadata.description);
  meta('meta[property="og:title"]', 'content', metadata.title);
  meta('meta[property="og:type"]', 'content', metadata.type);
  meta('meta[property="og:url"]', 'content', canonical);
  meta('meta[property="og:image"]', 'content', image);
  meta('meta[property="og:image:alt"]', 'content', imageAlt);
  meta('meta[name="twitter:title"]', 'content', metadata.title);
  meta('meta[name="twitter:description"]', 'content', metadata.description);
  meta('meta[name="twitter:image"]', 'content', image);
  meta('meta[name="twitter:image:alt"]', 'content', imageAlt);
  meta('link[rel="canonical"]', 'href', canonical);
  meta('meta[name="robots"]', 'content', metadata.robots);
  const structuredData = document.querySelector('#structured-data');
  if (structuredData) structuredData.textContent = serializeStructuredData(getStructuredData(route, data.specimens, base, metadata));
}

function render({ scroll = true } = {}) {
  if (!data) return;
  const route = resolveRoute(location.pathname);
  window.dispatchEvent(new CustomEvent('descent:route-before', { detail: route }));
  cleanupArchive();
  cleanupSpecimens();
  current = route;
  const main = document.querySelector('#page-content');
  let html = '';
  if (route.name === 'home') html = homePage();
  if (route.name === 'briefing') html = briefingPage();
  if (route.name === 'specimens') html = specimensPage(data.specimens);
  if (route.name === 'specimen') {
    const index = data.specimens.findIndex((item) => item.id === route.id);
    if (index < 0) {
      route.name = 'not-found';
      html = notFoundPage();
    } else {
      html = specimenPage(data.specimens[index], index, data.specimens.length);
      route.index = index;
    }
  }
  if (route.name === 'archive') html = archivePage(route.source);
  if (route.name === 'safety') html = safetyPage();
  if (route.name === 'credits') html = creditsPage();
  if (route.name === 'quiz') html = quizPage();
  if (route.name === 'not-found') html = notFoundPage();
  main.innerHTML = html;
  const metadata = metadataFor(route);
  document.title = metadata.title;
  document.body.dataset.page = route.name;
  document.body.classList.remove('scene-view');
  setActiveNav(route.nav);
  if (route.name === 'archive' && data.archive) initArchive(data.archive, { source: route.source, page: route.page });
  if (route.name === 'specimens' || route.name === 'specimen') initSpecimens(data.specimens, { detail: route.name === 'specimen', index: route.index });
  if (route.name === 'quiz') initQuiz();
  updateMetadata(route, metadata);
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  if (scroll) main.focus({ preventScroll: true });
  window.dispatchEvent(new CustomEvent('descent:route', { detail: route }));
}

export function refreshMetadata() {
  if (!data) return;
  const route = resolveRoute(location.pathname);
  const metadata = metadataFor(route);
  document.title = metadata.title;
  updateMetadata(route, metadata);
}

export function navigate(path, { replace = false } = {}) {
  const target = new URL(path, location.origin);
  if (target.origin !== location.origin) return;
  if (replace) history.replaceState({}, '', target.pathname + target.search + target.hash);
  else if (target.pathname + target.search !== location.pathname + location.search) history.pushState({}, '', target.pathname + target.search + target.hash);
  render();
}

export function getCurrentRoute() {
  return current;
}

export function setArchiveData(archive) {
  if (!data) return;
  data.archive = archive;
  if (current?.name === 'archive') initArchive(archive, { source: current.source, page: current.page });
}

export function initRouter(payload) {
  data = payload;
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[data-route]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
  });
  window.addEventListener('popstate', () => render());
  window.addEventListener('descent:metadata-refresh', refreshMetadata);
  const legacy = { '#briefing': '/briefing', '#specimens': '/specimens', '#archive': '/archive', '#safety': '/safety', '#top': '/' };
  if (location.hash && legacy[location.hash]) history.replaceState({}, '', legacy[location.hash]);
  render({ scroll: false });
}
