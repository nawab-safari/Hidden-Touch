import { canonicalPath } from './routes.js';

export const SITE_NAME = 'THE DESCENT';
export const DEFAULT_TITLE = 'THE DESCENT — Know what lurks below.';
export const DEFAULT_DESCRIPTION = 'A cinematic, fictional cybersecurity awareness field guide. Recognize warning signs and explore twelve training specimens.';
export const PRODUCTION_ORIGIN = 'https://hidden-touch.vercel.app';
export const PLACEHOLDER_ORIGIN = 'https://the-descent.example.invalid';

const descriptions = {
  home: DEFAULT_DESCRIPTION,
  briefing: 'Read the field guide, learn the risk labels, and understand how to inspect fictional cybersecurity specimens safely.',
  specimens: 'Explore twelve fictional cybersecurity specimens, their warning signs and reserved training domains.',
  archive: 'Explore supplied, unverified references without treating them as endorsements. External navigation requires confirmation.',
  safety: 'Practical cybersecurity awareness checks: verify independently, protect credentials and pause before interacting.',
  credits: 'Artwork, textures and font credits for THE DESCENT; fictional imagery is AI-assisted.',
  quiz: 'Test your instincts with five questions based on fictional cybersecurity specimens.',
  'not-found': 'This chamber does not exist. Return to THE DESCENT and choose a known route.',
};

const labels = {
  briefing: 'Briefing',
  specimens: 'Specimens',
  archive: 'Archive',
  safety: 'Safety',
  credits: 'Asset credits',
  quiz: 'Specimen quiz',
};

export function normalizeSiteOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('VITE_SITE_URL must be an absolute HTTP(S) origin.');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || (url.pathname && url.pathname !== '/')) {
    throw new Error('VITE_SITE_URL must contain only an HTTP(S) origin, with no path, credentials, query, or fragment.');
  }
  return url.origin;
}

export function isReservedSiteOrigin(value) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || host === '::1' || host === '[::1]' || host === 'example.com' || host.endsWith('.example.com') || host === 'example.org' || host.endsWith('.example.org') || host === 'example.net' || host.endsWith('.example.net') || host.endsWith('.example') || host.endsWith('.invalid') || host.endsWith('.test');
  } catch {
    return true;
  }
}

export function absoluteUrl(path, origin) {
  return new URL(path, normalizeSiteOrigin(origin)).href;
}

export function getSeoMetadata(route, specimens = [], options = {}) {
  const pathname = options.pathname || canonicalPath(route);
  const specimen = route.name === 'specimen' ? specimens.find((item) => item.id === route.id) : null;
  const notFound = route.name === 'not-found' || (route.name === 'specimen' && !specimen);
  const name = notFound ? 'not-found' : route.name;
  let title = DEFAULT_TITLE;
  if (name === 'briefing') title = 'Briefing — THE DESCENT';
  if (name === 'specimens') title = 'Specimens — THE DESCENT';
  if (name === 'specimen' && specimen) title = `${specimen.name} — THE DESCENT`;
  if (name === 'archive') title = 'Archive — THE DESCENT';
  if (name === 'safety') title = 'Safety — THE DESCENT';
  if (name === 'credits') title = 'Asset credits — THE DESCENT';
  if (name === 'quiz') title = 'Specimen quiz — THE DESCENT';
  if (name === 'not-found') title = 'Unknown chamber — THE DESCENT';
  const description = name === 'specimen' && specimen ? specimen.summary : descriptions[name] || descriptions.home;
  const queryPage = Number(new URLSearchParams(options.search || '').get('page'));
  const paginated = route.name === 'archive' && (Number(route.page || 1) > 1 || (Number.isFinite(queryPage) && queryPage > 1));
  const robots = options.noindex || notFound ? 'noindex,nofollow' : paginated ? 'noindex,follow' : 'index,follow';
  return {
    name,
    title,
    description,
    path: notFound ? pathname : canonicalPath(route, pathname),
    robots,
    specimen,
    type: specimen ? 'article' : 'website',
  };
}

export function getStructuredData(route, specimens, origin, metadata = getSeoMetadata(route, specimens)) {
  if (metadata.name === 'not-found') return null;
  const base = normalizeSiteOrigin(origin);
  const root = absoluteUrl('/', base);
  const canonical = absoluteUrl(metadata.path, base);
  const image = absoluteUrl('/og-image.jpg', base);
  const websiteId = `${root}#website`;
  const graph = [
    {
      '@type': 'WebSite',
      '@id': websiteId,
      url: root,
      name: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      inLanguage: 'en',
    },
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: metadata.title,
      description: metadata.description,
      isPartOf: { '@id': websiteId },
      primaryImageOfPage: { '@type': 'ImageObject', url: image },
      inLanguage: 'en',
    },
  ];
  if (metadata.name === 'specimens' && specimens.length) {
    graph.push({
      '@type': 'ItemList',
      name: 'Fictional cybersecurity specimens',
      numberOfItems: specimens.length,
      itemListElement: specimens.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: absoluteUrl(`/specimens/${item.id}`, base),
      })),
    });
  }
  if (metadata.name !== 'home') {
    const items = [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: root },
    ];
    if (metadata.name === 'specimen' && metadata.specimen) {
      items.push(
        { '@type': 'ListItem', position: 2, name: 'Specimens', item: absoluteUrl('/specimens', base) },
        { '@type': 'ListItem', position: 3, name: metadata.specimen.name, item: canonical },
      );
    } else if (metadata.name === 'archive' && (route.source || 'all') !== 'all') {
      items.push(
        { '@type': 'ListItem', position: 2, name: 'Archive', item: absoluteUrl('/archive', base) },
        { '@type': 'ListItem', position: 3, name: route.source === 'categorized' ? 'Categorized' : 'Uncategorized', item: canonical },
      );
    } else {
      items.push({ '@type': 'ListItem', position: 2, name: labels[metadata.name] || metadata.title, item: canonical });
    }
    graph.push({ '@type': 'BreadcrumbList', itemListElement: items });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

export function serializeStructuredData(value) {
  if (!value) return '';
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
