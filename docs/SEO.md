# Search engine readiness

The public crawler files are **`robots.txt`** and **`sitemap.xml`** (not `robotics.txt`). They are generated before every Vite build by `scripts/seo.mjs`.

## Required public origin

The production origin for this project is **`https://hidden-touch.vercel.app`**, configured in `.env.production`. It is used for canonical, Open Graph/Twitter, JSON-LD, `robots.txt`, and `sitemap.xml` URLs. The origin is absolute HTTPS and has no path, query, fragment, credentials, or trailing slash.

The reserved `https://the-descent.example.invalid` value remains only as a fallback when no origin is configured and is intentionally rejected by deployment validation. No Search Console verification or submission is performed by this configuration change.

For the standard production build and validation, run:

```bash
npm run seo
npm run seo:check
npm run build
node scripts/prepare-deploy.mjs
```

To build for staging or another deployment, override `VITE_SITE_URL` in the hosting provider or CI environment. For example:

```bash
VITE_SITE_URL="https://your-public-domain.com" npm run build
VITE_SITE_URL="https://your-public-domain.com" node scripts/prepare-deploy.mjs
```

`.env` and local environment overrides are ignored. `.env.production` is intentionally committed because it contains only the public origin, not credentials or verification tokens. Keep `VITE_GOOGLE_SITE_VERIFICATION` and other secrets in the hosting provider or CI environment.

## Crawler files

- Production `robots.txt` allows crawling and points to the absolute sitemap URL. It deliberately does **not** disallow archive pagination: those URLs are marked `noindex,follow`, and search engines need to crawl them to read that directive.
- Staging builds with `VITE_NO_INDEX=true` emit `Disallow: /`, noindex meta tags, an empty sitemap, and an `X-Robots-Tag: noindex, nofollow` deployment header. Optional Basic Auth is still supported by the deployment script.
- `sitemap.xml` contains the 21 canonical public routes: the overview, briefing, specimen index, all 12 specimen details, three archive entry points, safety, quiz, and credits. It excludes unknown paths, archive pagination, and non-indexable staging routes. Thirteen image entries cover the home hero and all twelve specimen images for Google Images discovery.
- `public/_headers` gives `robots.txt` and `sitemap.xml` a one-hour cache policy. Asset caching remains unchanged.

## Prerendered crawlable HTML

The build emits route documents such as `dist/briefing/index.html` and `dist/specimens/001/index.html`, plus `dist/index.html` and a noindex `dist/404.html`. Netlify rewrites in both `public/_redirects` and `netlify.toml` point clean URLs to those documents. The Vite preview has an equivalent rewrite for local production checks.

Each document contains its own visible page content, title, description, canonical URL, Open Graph/Twitter metadata, and JSON-LD before JavaScript runs. The archive's first page is also prerendered as safe, text-only cards; interactive archive cards replace them after hydration. Dedicated pagination shells carry `noindex,follow` in their initial HTML, while query-string pagination keeps the source canonical URL. Unknown routes still return the real 404 document on Netlify.

The router keeps metadata synchronized during client navigation. Canonical URLs exclude query strings and archive pagination. Legacy specimen IDs resolve to their padded canonical IDs.

## Structured data

The build and router share `src/seo.js` and `src/routes.js`. JSON-LD includes:

- `WebSite` and `WebPage` for the site and current route.
- `BreadcrumbList` where a breadcrumb hierarchy exists.
- `ItemList` for the twelve visible fictional specimens.

Markup is escaped before being embedded. No review, rating, FAQ, or other unsupported rich-result claims are added.

## Google Search Console

1. Verify ownership using Google's DNS or HTML-tag method. For HTML-tag verification, set `VITE_GOOGLE_SITE_VERIFICATION` to the supplied token before building; leave it blank when using DNS verification.
2. Deploy the production build, then confirm that `/robots.txt` and `/sitemap.xml` return 200 on `https://hidden-touch.vercel.app`.
3. Submit or resubmit `https://hidden-touch.vercel.app/sitemap.xml` in Search Console.
4. Use URL Inspection to check canonical selection, indexing status, and rendered content for the home page and important specimen routes. Request indexing for priority pages when appropriate.
5. Monitor the Pages and Indexing reports. Search engines control crawling and indexing; these files and metadata improve discoverability but do not guarantee ranking or immediate indexing.

## Validation

- `npm run seo:check` verifies that both generated files match the current environment.
- `node scripts/prepare-deploy.mjs` rejects reserved origins and checks sitemap origins, required prerendered files, the sitemap reference, and the noindex 404.
- `npm test` covers route metadata, JSON-LD, archive text cards, sitemap/redirect consistency, staging directives, and URL validation.
- `npm run test:playwright` covers client-side canonical and robots updates.
