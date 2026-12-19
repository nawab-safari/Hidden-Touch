import { defineConfig, loadEnv } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import { notFoundPage } from './src/pages.js';

const placeholder = 'https://the-descent.example.invalid';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const origin = (env.VITE_SITE_URL || placeholder).replace(/\/$/, '');
  return {
    server: { host: '0.0.0.0', allowedHosts: true },
    preview: { host: '0.0.0.0', allowedHosts: true },
    plugins: [{
      name: 'descent-seo',
      apply: 'build',
      transformIndexHtml(html) {
        return html
          .replace('content="index,follow"', `content="${env.VITE_NO_INDEX === 'true' ? 'noindex,nofollow' : 'index,follow'}"`)
          .replaceAll(`${placeholder}/`, `${origin}/`)
          .replaceAll('content="/og-image.jpg"', `content="${origin}/og-image.jpg"`);
      },
      async closeBundle() {
        const html = await readFile('dist/index.html', 'utf8').catch(() => null);
        if (!html) return;
        const notFound = html
          .replace('<title>THE DESCENT — Know what lurks below.</title>', '<title>Unknown chamber — THE DESCENT</title>')
          .replace('content="index,follow"', 'content="noindex,nofollow"')
          .replace(/<main id="page-content"[^>]*>[\s\S]*?<\/main>/, `<main id="page-content" class="page-content" tabindex="-1">${notFoundPage()}</main>`);
        await writeFile('dist/404.html', notFound);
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
