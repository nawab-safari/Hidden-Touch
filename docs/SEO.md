# Search engine readiness

The public crawler files are **`robots.txt`** and **`sitemap.xml`** (not `robotics.txt`). They are generated before every Vite build by `scripts/seo.mjs`.

## Required public origin

Set `VITE_SITE_URL` to the site's real absolute HTTPS origin, with no path, query, fragment, credentials, or trailing slash. The repository default, `https://the-descent.example.invalid`, is only a reserved local placeholder and is intentionally rejected by the deployment check. No public origin or Search Console verification is configured in this repository.

For a local production build, use the same value for generation, building, and validation:

```bash
export VITE_SITE_URL="https://your-public-domain.com"  # replace with the real origin
npm run seo
npm run seo:check
npm run build
node scripts/prepare-deploy.mjs
```

`.env` and other environment files are ignored. Set the value in the hosting provider or CI environment rather than committing credentials or verification tokens.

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
2. Deploy with the real `VITE_SITE_URL`, then confirm that `/robots.txt` and `/sitemap.xml` return 200 on that same origin.
3. Submit `https://your-public-domain.com/sitemap.xml` in Search Console, replacing the example with the real origin.
4. Use URL Inspection to check canonical selection, indexing status, and rendered content for the home page and important specimen routes. Request indexing for priority pages when appropriate.
5. Monitor the Pages and Indexing reports. Search engines control crawling and indexing; these files and metadata improve discoverability but do not guarantee ranking or immediate indexing.

## Validation

- `npm run seo:check` verifies that both generated files match the current environment.
- `node scripts/prepare-deploy.mjs` rejects reserved origins and checks sitemap origins, required prerendered files, the sitemap reference, and the noindex 404.
- `npm test` covers route metadata, JSON-LD, archive text cards, sitemap/redirect consistency, staging directives, and URL validation.
- `npm run test:playwright` covers client-side canonical and robots updates.
