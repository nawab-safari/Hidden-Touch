# THE DESCENT

A dark, cinematic cybersecurity-awareness experience built with Vite 8.4.2 and Three.js 0.187.0. It is **strictly for educational purposes only and for awareness**. Fictional specimens are separate from the supplied, unverified link archive; no destinations are scanned or endorsed.

## Run

```bash
npm install
npm run dev
```

Vite binds to `0.0.0.0`. Use `npm run build` for production, `npm run preview` to preview it, `npm test` for unit tests, and `npm run test:browser` for browser checks (it starts Vite if needed). See [quality and release checks](docs/QUALITY.md) for Playwright, Lighthouse, budgets, profiling, and deployment.

## Pages

- `/` — cinematic overview and live Three.js tunnel.
- `/briefing` — usage guidance and risk legend.
- `/specimens` — twelve unique fictional chambers with category/risk/text filters.
- `/specimens/001` through `/specimens/012` — dedicated specimen pages, imagery, red flags, anatomy, previous/next navigation, and a 3D view toggle.
- `/archive` — paginated supplied links (12 per page), category/source/risk/text filters, and an external-link warning.
- `/archive/categorized` and `/archive/uncategorized` — source-specific archive entry points.
- `/safety` — interactive checklist and educational disclaimer.
- `/quiz` — five-question, client-side training quiz with explanations and reset.
- `/credits` — artwork, texture, and font credits.

Routes use the History API. The production build prerenders known routes as static HTML, and Netlify’s `public/_redirects` and `netlify.toml` serve those documents as 200 while unlisted paths return the build-generated `dist/404.html`. The Vite preview applies equivalent clean-URL rewrites. Unknown client-side routes are also marked `noindex,nofollow`.

## Scene structure

- `src/scene/Engine.js` — renderer, resize, render loop, visibility pause, quality and performance sampling.
- `src/scene/World.js` — Catmull-Rom tunnel, CC0 PBR concrete/rust, instanced ribs, practical lights, fog, and environment reflections.
- `src/scene/Specimen.js` — black-glass slabs, lazy WebP screens, category geometry, idle motion, and dormant/active/inspected states.
- `src/scene/SpecimenManager.js` — twelve specimens, proximity loading, raycast targets, and enter/leave events.
- `src/scene/CameraRig.js` — spline math, dwell-zone easing, damped camera, look-ahead spline, sway, and pointer parallax.
- `src/scene/PostFX.js` — RenderPass, bloom, grain/vignette/chromatic pass, and final OutputPass.
- `src/scene/Particles.js` — custom shader dust and embers with density/speed uniforms.
- `src/scene/api.js` — public scene API.
- `src/scene/harness.js` — dev-only slider and quality controls, available at `/?scene=1`.

## Scene API

```js
import * as scene from './src/scene/api.js';
scene.initScene(document.querySelector('#scene-canvas'), specimens);
scene.setProgress(.5);
scene.focusSpecimen(3);
scene.setSpecimenState(3, 'inspected');
scene.triggerGlitch(.6, 300);
scene.setQuality('medium');
scene.onSpecimenHover((index) => console.log(index));
scene.onSpecimenClick((index) => console.log(index));
scene.dispose();
```

`specimen:enter` and `specimen:leave` bubble from the canvas with `detail.index`; `detail.source` is `chamber` for camera progression or `hover` for pointer transitions. `-1` means no hovered specimen. `setParticleDensity(0..1)`, `setParticleSpeed(0..2)`, and `setViewportTarget(element|null)` are additional controls. The viewport helper shifts the fixed canvas camera to a DOM panel without moving the canvas. `getState()` reports progress, target, active/hovered index, quality, reduced-motion state, per-specimen states/texture readiness, render statistics, and synchronized renderer/composer pixel ratios. The API is independent of GSAP; `src/anim/descent.js` maps the scroll timeline to the public API and the router focuses dedicated specimen pages. Native scrolling remains available without the animation module. The overview defers Three.js until user interaction; specimens start it automatically. `?scene=1` forces scene initialization and enables the dev harness; `?static=1` selects the static fallback. Software WebGL starts in low quality; the scene also adapts if sustained frames are slow. Press `P` for dev renderer statistics and `D` for the animation panel.

## Data and assets

- `public/data/specimens.json` is served at `/data/specimens.json`; `data/specimens.json` and root `specimens.json` are matching copies.
- Each of the twelve specimens has a unique seeded 1600×1000 WebP, an 800×500 mobile variant and a 24px base64 LQIP. `assets/PROMPTS.md` contains the style bible, hard rules and all prompts; `assets/REVIEW.md` is the review checklist.
- `assets/manifest.json` (also served at `/assets/manifest.json`) records prompts, negative prompts, tool/model disclosure, seeds, dates, licenses, variants, dimensions, file sizes and PBR provenance. Selected PNG masters are tracked in `assets/source/imagery/` for reproducibility.
- `npm run assets` regenerates responsive WebP/AVIF imagery, four deterministic Sharp grade variations, LQIPs, synchronized specimen data, 1K/2K KTX2 maps and 3×3 tiling previews. `npm run assets:check` validates outputs. The live tunnel uses 1K KTX2 concrete/rusted-metal with WebP fallback; `?texture=2k` selects the 2K maps.
- `public/archive-data.json` is the sanitized merge of both supplied attachments. It preserves source order and categorized repeats, skips cross-source repeats, and withholds explicit or potential child-exploitation references.
- `assets/CREDITS.md` and `/assets/CREDITS.md` document AI tool limitations, Poly Haven/ambientCG CC0 PBR maps, Basis/Three.js and fonts. Latin WOFF2 fonts and their OFL licenses are published in `public/assets/fonts/` and `public/assets/licenses/`.

To regenerate the archive from local copies of the attachments:

```bash
npm run import:links -- '/path/to/deeplinks categorized.txt' '/path/to/deeplinks uncategorized.txt'
```

The importer does not visit destinations. The site never marks supplied links verified safe; external navigation requires confirmation.

## Release configuration

The production origin is `https://hidden-touch.vercel.app`, configured in `.env.production`. Override `VITE_SITE_URL` for staging or another deployment, and set `VITE_NO_INDEX=true` for a staging preview. `npm run build` generates prerendered route HTML, canonical/Open Graph/Twitter metadata, JSON-LD, `robots.txt`, `sitemap.xml`, and a 404 document. See [search engine readiness](docs/SEO.md) for Search Console setup and [quality and release checks](docs/QUALITY.md) for validation. Optional manual Netlify deployment is configured in `.github/workflows/deploy.yml`; it requires GitHub environment secrets and does not run automatically.
