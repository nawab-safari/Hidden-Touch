export function resolveRoute(pathname = '/') {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { name: 'home', nav: 'home' };
  if (path === '/briefing') return { name: 'briefing', nav: 'briefing' };
  if (path === '/specimens') return { name: 'specimens', nav: 'specimens' };
  const specimen = path.match(/^\/specimens\/(\d{1,3})$/);
  if (specimen) return { name: 'specimen', nav: 'specimens', id: specimen[1].padStart(3, '0') };
  if (path === '/archive') return { name: 'archive', nav: 'archive', source: 'all' };
  const archive = path.match(/^\/archive\/(categorized|uncategorized)(?:\/page\/(\d+))?$/);
  if (archive) return { name: 'archive', nav: 'archive', source: archive[1], page: Number(archive[2] || 1) };
  const archivePage = path.match(/^\/archive\/page\/(\d+)$/);
  if (archivePage) return { name: 'archive', nav: 'archive', source: 'all', page: Number(archivePage[1]) };
  if (path === '/safety') return { name: 'safety', nav: 'safety' };
  if (path === '/credits') return { name: 'credits', nav: 'credits' };
  if (path === '/quiz') return { name: 'quiz', nav: 'quiz' };
  return { name: 'not-found', nav: 'home' };
}

export function canonicalPath(route, fallback = '/') {
  if (route.name === 'home') return '/';
  if (route.name === 'briefing') return '/briefing';
  if (route.name === 'specimens') return '/specimens';
  if (route.name === 'specimen' && /^\d{3}$/.test(route.id || '')) return `/specimens/${route.id}`;
  if (route.name === 'archive') {
    if (route.source === 'categorized') return '/archive/categorized';
    if (route.source === 'uncategorized') return '/archive/uncategorized';
    return '/archive';
  }
  if (route.name === 'safety') return '/safety';
  if (route.name === 'credits') return '/credits';
  if (route.name === 'quiz') return '/quiz';
  return fallback;
}

export function publicRoutePaths(specimens = []) {
  return [
    '/',
    '/briefing',
    '/specimens',
    ...specimens.map((item) => `/specimens/${item.id}`),
    '/archive',
    '/archive/categorized',
    '/archive/uncategorized',
    '/safety',
    '/quiz',
    '/credits',
  ];
}
