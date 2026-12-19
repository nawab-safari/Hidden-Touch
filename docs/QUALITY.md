# Quality, performance and release checks

## Run locally

```bash
npm ci
npm run check                  # lint, Node tests, fictional scan, asset integrity
npm run build                  # generates SEO and the static 404, then builds dist/
npm run test:browser           # Chromium smoke; starts Vite if necessary
npm run test:playwright        # Chromium interaction, accessibility and visual tests
npm run audit:lighthouse -- --label=optimized
npm run budgets                # size-limit plus Lighthouse budget assertions
npm run lighthouse:ci          # three Fast 4G Lighthouse runs (preview must be running)
npm run profile -- --label=optimized --adaptive
```

The production preview is `npm run preview -- --port 4173`; the development preview is `npm run dev -- --port 5173`. Scripts default to localhost for local execution, not for browser-facing application requests. Override `AUDIT_URL`, `BASE_URL` or `PROFILE_URL` when testing another origin. Use `LHCI_START_SERVER=true npm run lighthouse:ci` to auto-start the production preview. The Chromium QA scripts use `@sparticuz/chromium` unless `CHROME_PATH` is supplied. Playwright's bundled browser is not needed for Chromium in this configuration.

The optional cross-browser commands are:

```bash
npx playwright install --with-deps firefox webkit
npm run test:playwright -- --project=firefox --project=webkit
npm run test:playwright -- --project=android --project=iphone --project=tablet --project=1080p --project=4k --grep "all twelve|five-question|200 percent"
```

Chromium, Firefox, WebKit and the mobile/tablet/desktop projects are defined in `playwright.config.js`. The GitHub quality workflow runs Chromium by default and has a separate cross-browser job. The four checked-in visual baselines (`tests/visual/`) are owned by desktop Chromium; other projects skip those snapshots. The Chromium-only WebGL context-loss test is skipped in Firefox/WebKit. CI has not been observed from this workspace.

## Automated coverage

- Node tests cover animation math, archive import/filtering, synchronized fictional specimens, responsive imagery, KTX2 headers and routing.
- Playwright checks all 12 detail routes, fictional reserved addresses, filters, dialog keyboard focus/live state, the five-question quiz, 404/noindex/canonical and skip link, persistent effects, overflow/200% zoom, axe WCAG 2.2 AA, scene loading/proximity disposal/context restoration, composer DPR synchronization and four visual baselines.
- The browser smoke additionally covers intro/debug controls, scroll synchronization, archive pagination/filters, 3D view toggling, sound, mobile and reduced motion.
- The fictional scan checks all three specimen data copies and published imagery; it verifies reserved domains, no outbound fictional links, and no EXIF/IPTC/XMP/ICC/comments.

## Budgets and interpretation

Lighthouse uses mobile 390×844, DPR 1, Fast 4G (9,216 kbps), and 4× simulated CPU slowdown. CI collects three runs and asserts median LCP `< 2.5s`, TBT `< 200ms`, CLS `< .1`, first-screen transfer `< 4 MB`, and accessibility/best-practices/SEO `>= 95`. The JavaScript budget includes all emitted JavaScript (including lazy chunks and the Basis transcoder) and is `350 kB` gzip. The Three.js scene is intentionally deferred on the overview until user interaction; the overview audit measures the initial content, not sustained 3D performance.

The latest production audit after the SEO changes returned **100** for accessibility, best-practices, and SEO, but **70** for performance under the software-rendered Fast 4G/4× CPU profile: **460ms LCP**, **3,698ms TBT**, **0 CLS**, and **196,444 bytes** transferred. JavaScript was **291.59 kB gzip**. The TBT budget currently fails in this environment; the same blocking-time result was reproduced with prerendering disabled, so it should be investigated separately before release. An earlier run before the final SEO edits returned **100/100/100/100** with **533ms LCP**, **2ms TBT**, and **0 CLS**; earlier three-run LHCI medians were **441ms LCP**, **9ms TBT**, and **0 CLS**. These are observations, not service-level guarantees. Reports are written under ignored `artifacts/` paths; LHCI writes to `artifacts/lighthouse-ci/`.

The adaptive profiler uses Chromium SwiftShader at 1440×900; this is software rendering, not a physical-device GPU benchmark. It records scene state, frame deltas, draw calls/triangles, heap, CPU samples, Spector command timings and a network log. Quality starts at high for the profiler, then adapts to medium/low as needed; software WebGL is detected and starts at low for regular visits. `P` shows dev render statistics; `D` opens the animation panel. The latest local run measured **1.32 FPS**, **1,850ms p99**, about **21.7 draw calls/frame** and **4,140 triangles/frame**; adaptive quality moved high → medium → low, and Spector captured **40 draw calls** at high quality. Reports go to `artifacts/profiles/`. Do not interpret headless SwiftShader FPS as real-device FPS.

## Release and SEO

The production origin is `https://hidden-touch.vercel.app`, configured in `.env.production`; override `VITE_SITE_URL` for another deployment. The reserved `https://the-descent.example.invalid` fallback is rejected by deployment validation. `VITE_NO_INDEX=true` sets meta robots and `robots.txt` to disallow indexing; the Netlify deployment workflow also adds an `X-Robots-Tag` header for staging and optionally configures Basic Auth when `BASIC_AUTH_USER` and `BASIC_AUTH_PASSWORD` are available as GitHub environment secrets. `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` are required for optional manual deployment. The hosted Vercel deployment and Search Console status have not been independently verified by local checks.

`public/_redirects` and `netlify.toml` serve prerendered route documents as 200 and all unlisted routes as 404 via `dist/404.html`. The build emits route-specific HTML, canonical/social metadata, JSON-LD, `robots.txt`, and a 21-URL sitemap; the 404 includes `noindex,nofollow`. Vite preview has equivalent clean-URL rewrites but does not reproduce Netlify's HTTP status handling. Archive pagination is canonical to its source and marked `noindex,follow`, and is intentionally not disallowed in robots.txt. The first archive page is prerendered as text-only cards; the separate supplied archive remains unverified and requires confirmation before external navigation. See [search engine readiness](SEO.md) for Search Console verification and submission steps.
