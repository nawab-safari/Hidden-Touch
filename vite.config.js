import { defineConfig, loadEnv } from 'vite';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { prerenderSite } from './scripts/prerender.mjs';
import { publicRoutePaths } from './src/routes.js';
import { normalizeSiteOrigin, PLACEHOLDER_ORIGIN, PRODUCTION_ORIGIN } from './src/seo.js';

const routeSpecimens = JSON.parse(readFileSync(new URL('./specimens.json', import.meta.url), 'utf8'));
const prerenderedPaths = new Set(publicRoutePaths(routeSpecimens));

function previewTarget(pathname) {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/') return null;
  if (prerenderedPaths.has(normalized)) return `${normalized}/index.html`;
  if (/^\/archive\/page\/\d+$/.test(normalized)) return '/archive/page/index.html';
  const archive = normalized.match(/^\/archive\/(categorized|uncategorized)\/page\/\d+$/);
  return archive ? `/archive/${archive[1]}/page/index.html` : null;
}

function escapeAttribute(value) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const origin = normalizeSiteOrigin(env.VITE_SITE_URL || PLACEHOLDER_ORIGIN);
  const noindex = env.VITE_NO_INDEX === 'true';
  return {
    server: { host: '0.0.0.0', allowedHosts: true },
    preview: { host: '0.0.0.0', allowedHosts: true },
    plugins: [{
      name: 'descent-seo',
      apply: 'build',
      transformIndexHtml(html) {
        let transformed = html
          .replace('content="index,follow"', `content="${noindex ? 'noindex,nofollow' : 'index,follow'}"`)
          .replaceAll(`${PLACEHOLDER_ORIGIN}/`, `${origin}/`)
          .replaceAll(`${PRODUCTION_ORIGIN}/`, `${origin}/`)
          .replaceAll('content="/og-image.jpg"', `content="${origin}/og-image.jpg"`);
        const verification = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
        if (verification && !transformed.includes('name="google-site-verification"')) {
          transformed = transformed.replace('</head>', `    <meta name="google-site-verification" content="${escapeAttribute(verification)}" />\n  </head>`);
        }
        return transformed;
      },
      async closeBundle() {
        const template = await readFile('dist/index.html', 'utf8').catch(() => null);
        if (!template) return;
        const specimens = JSON.parse(await readFile('specimens.json', 'utf8'));
        const archive = JSON.parse(await readFile('public/archive-data.json', 'utf8'));
        await prerenderSite({ distDir: 'dist', template, specimens, archive, origin, noindex });
      },
    }, {
      name: 'descent-preview-routes',
      configurePreviewServer(server) {
        server.middlewares.use((request, response, next) => {
          if (!request.url) return next();
          const url = new URL(request.url, 'http://preview.local');
          const target = previewTarget(url.pathname);
          if (target) request.url = `${target}${url.search}`;
          next();
        });
      },
    }],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'three-core', test: /node_modules[\\/]three[\\/]build[\\/]three\.core\.js/, priority: 3 },
              { name: 'three-renderer', test: /node_modules[\\/]three[\\/]build[\\/]three\.module\.js/, priority: 2 },
              { name: 'three-addons', test: /node_modules[\\/]three[\\/]examples/, priority: 1 },
            ],
          },
        },
      },
    },
  };
});
