# THE DESCENT — animation layer

The animation layer adds choreography to the routed layout, specimen data, archive, and Three.js scene. Its entry point is loaded separately from the router so a failed animation import cannot prevent content from rendering.

## Versions and entry points

- GSAP **3.15.1** (core/free plugins): `ScrollTrigger`, `SplitText`, `Flip`, and `CustomEase`.
- Lenis **1.3.30**; `autoRaf` is off. The GSAP ticker owns `lenis.raf(time * 1000)` and `gsap.ticker.lagSmoothing(0)` is applied.
- `src/anim/gsap-setup.js` registers plugins, defaults, the `descend` and `dwell` custom eases, Lenis, scroll locks, and font/image refreshes.
- `src/anim/index.js` exports `initAnimations()` and `killAnimations()`. `main.js` calls `initAnimations({ getScene, getRoute, getSpecimens })` and keeps the animation import isolated from the router.
- `initAnimations()` is idempotent. `killAnimations()` kills route and UI triggers/tweens, SplitText instances, Lenis, debug UI, and inline animation styles. Vite HMR disposal and `pagehide` call it.

## Hooks and choreography

| Hook | Behavior |
| --- | --- |
| `[data-gsap="hero"]`, `title`, `subtitle`, `cue` | Black intro with a thin progress line and mono `000–100`; title characters rise through masks with `.04` stagger and a slight blur-to-sharp transition. The title emits one scene glitch. Subtitle and pulsing Begin cue follow. Click or any key skips. The intro is shown once per tab session. |
| `[data-gsap="sequence"]` | One master `ScrollTrigger` with `scrub: 1.2`. A dwell-eased proxy maps raw scroll progress to `scene.setProgress()`; this is the scroll time dilation layer. The virtual budget is `120vh` per specimen (`72vh` on mobile); it is capped to the route’s actual scroll range so the existing grid and footer are not rewritten. |
| `[data-gsap="specimen"]` | Enter at `top 70%`; leave at `bottom 30%`. Cards slide from alternating slab sides, rotate Y `18 → 0`, translate Z `−200 → 0`, and fade in. The badge scales `1.6 → 1` with a shake/ring; flags stagger `.08` with a scanline wipe; images clip-reveal and parallax on desktop. Leaving applies Z retreat, blur to `6px`, and opacity `.25`. |
| `[data-gsap="specimen-badge"]`, `specimen-index`, `specimen-image`, `specimen-flags` | Child hooks used by the card timelines. |
| `[data-gsap="modal"]` | Anatomy opens with a Flip from the originating card/detail, pauses Lenis and scrub, and sets the specimen to `inspected`. Summary, red flags, and what-to-do sections stagger in. Close, Escape, and backdrop reverse the Flip, restore `active`, resume Lenis, and return focus. Focus is trapped while open. |
| `[data-gsap="section"]` | Hero → Briefing → Sequence → Archive route changes shrink/darken the outgoing section and scale/blur-in the incoming section. Mobile uses opacity only. |
| `[data-gsap="archive-grid"]`, `archive-card` | Archive cards fall from deep Z with `ScrollTrigger.batch` and `stagger: { amount: .8, grid: 'auto', from: 'center' }`. |
| `[data-gsap="filters"]` | Grid updates capture Flip states before rendering. Survivors move, exits fade/scale down, and entries fade/scale up. Mobile/reduced motion use opacity only. |
| `[data-gsap="progress"]`, `nav`, `cursor` | Rail fill follows scrub; the current number rolls with SplitText/yPercent. The nav hides/reveals by scroll direction and reveals on focus. The cursor uses `quickTo` at `.35` for x/y, scales/glows on interactive targets, and uses difference blending over headings. |

`data-flip-id` is stable on specimens and archive entries. The router emits `descent:route-before` before replacing the page and `descent:route` after rendering. Grids emit `descent:grid-before` and `descent:grid-update` so Flip can capture geometry before DOM replacement. Modal events are `descent:modal-before-open`, `descent:modal-open`, and cancelable `descent:modal-close`.

## Scene synchronization

The animation layer calls only public scene methods: `setProgress`, `setSpecimenState`, `triggerGlitch`, `setParticleSpeed`, `setBloomStrength`, `setFogDensity`, and `setDepthOfField`. These public controls are implemented in `src/scene/api.js`.

- `dwell` has a nearly flat middle and is aligned to the scene’s chamber-center dwell.
- Lenis velocity maps to particle speed and bloom; depth-of-field also shifts subtly at chamber edges. Fog rises between chambers and falls inside them.
- Chamber crossings emit a `350ms` `triggerGlitch(.6, 350)`, an RGB overlay, and `2px` active-card jitter on desktop; crossings are throttled to at most once per 700ms, and do not run on mobile or reduced motion.
- DOM and scene use the same `specimen:enter` / `specimen:leave` event names and `{ index, id, source }` shape. DOM events use `source: 'dom'`; scene events retain `source: 'chamber'` or `'hover'`.
- HARMFUL cards have a rare red border/text-shadow flicker; SUSPICIOUS cards breathe amber; VERIFIED-SAFE cards remain steady green without flicker.

## Text API

All helpers in `src/anim/text.js` have the same `(element, options)` signature and return a GSAP timeline:

```js
import { revealChars, revealWords, revealLines, scrambleIn, glitchText } from './src/anim/text.js';

revealChars('#hero-title', { stagger: .04, blur: 8 });
revealWords('.subtitle', { duration: .6 });
revealLines('.copy', { stagger: .08 });
scrambleIn('.status', { duration: .8 });
glitchText('.warning', { once: true });
```

`element` may be an element, selector, or NodeList-like collection. `options` include `duration`, `stagger`, `ease`, `paused`, `reduced`, `mobile`, `blur`, `mask`, and `revert`. SplitText is reverted after completion by default; `killTextEffects()` restores split and scramble content.

## Accessibility and performance

- `gsap.matchMedia()` handles `(prefers-reduced-motion: reduce)` and `(max-width: 768px)`; changing either preference reinitializes the layer.
- Reduced motion skips intro, Lenis, scrub, glitch, parallax, and 3D scroll travel. Only `.3s` opacity fades remain; native scroll and focus stay available.
- Mobile uses shorter distances, opacity-only choreography, no custom cursor, no blur filters, and no 3D parallax/DOF. The existing grid and route structure remain unchanged.
- Animations prefer transforms and opacity. `will-change` is limited to the active/entering card and is cleared on leave/kill. Archive uses `ScrollTrigger.batch`.
- `ScrollTrigger.refresh()` runs after fonts and route images settle, and on route changes. The intro has a bounded asset wait and a skip path.
- Base content is never hidden by CSS. The animation module is dynamically imported; if it fails, the router, native dialog, and fallback scroll scene remain usable.

## Dev panel

In Vite development mode, press **D** to open the animation panel. It shows scroll progress, current specimen, Lenis velocity, and a marker toggle. Markers are created in dev but hidden until toggled; production does not create them. The panel ignores D inside inputs and open dialogs. `window.__DESCENT_ANIM__.getState()` and `.refresh()` are also available in dev.

## Verification

```bash
npm test
npm run build
npm run test:browser
```

The browser smoke script starts Vite when necessary; it defaults to `http://127.0.0.1:5173` (override with `BASE_URL`). It covers routes, intro/debug, scroll sync, the 12 specimens, archive filters/pagination, modal locks/focus, 3D toggle, sound, mobile, and reduced motion. The animation unit tests cover dwell mapping, chamber indexing, velocity/fog mapping, and mobile distance budgets.
