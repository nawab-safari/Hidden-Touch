# THE DESCENT — style guide

## 01 / Intent

Quiet menace, not cheap gore. The site should feel like a high-end horror title screen crossed with a forensic lab: slow, deliberate, precise, and mostly near-black. The interface is a tool for observation, not an endorsement of any destination.

## 02 / Color

| Token | Value | Use |
| --- | --- | --- |
| `--bg-void` | `#050507` | Page canvas and deep shadow |
| `--bg-surface` | `#0b0c10` | Panels and card backgrounds |
| `--bg-elevated` | `#12141a` | Raised surfaces and active data panels |
| `--text-primary` | `#e8e9ed` | Main copy, headings, and controls |
| `--text-muted` | `#7c8090` | Secondary copy and labels; use stronger contrast on small text when necessary |
| `--accent-danger` | `#ff2e4d` | High-risk signals, primary action, and rare emphasis |
| `--accent-warn` | `#ffb020` | Suspicious signals and caution notices |
| `--accent-safe` | `#2effc4` | Verified-safe signals only; never for an unverified address |
| `--accent-glow` | `rgba(255, 46, 77, 0.35)` | Restrained red glow; avoid large glowing surfaces |

Use accent colors sparingly. Never communicate risk through color alone: every signal also has a written label. Unverified is neutral gray, not green. No supplied entries are marked verified safe; the two verified-safe controls are explicitly fictional.

## 03 / Typography

- **Display:** Bebas Neue; uppercase, tight leading, restrained tracking. Use for the hero and section headings only.
- **Body/UI:** Space Grotesk; sentence case and short, professional copy.
- **Data/labels:** JetBrains Mono; uppercase and wider letter spacing for metadata, sequence numbers, and risk badges.
- The fluid scale is defined in `theme.css` using `clamp()`. Keep the hierarchy obvious at mobile widths.

## 04 / Layout and surfaces

- `--max-width` and `--gutter` control the content rail. Keep the rail consistent across the header, hero, archive, and footer.
- Use hairline borders and 2–4px corner radii; avoid generic glass cards and excessive rounding.
- Suggested PBR vocabulary: wet concrete, rusted metal, black glass, and cracked screens. The generated environment images follow this palette; do not add real logos, brands, or people to the artwork.
- Scanlines are optional and reserved for data panels (`.scanlines`); never put them over body copy.

## 05 / Motion and atmosphere

- Three.js `FogExp2` density: `0.035`. Keep bloom subtle (`0.19` strength); grain is 4–6% and vignette/chromatic aberration stay at the edges.
- Dust and embers drift slowly. GSAP entrances are short and deliberate; heading glitches occur once every 8–12 seconds and are low intensity.
- Honor `prefers-reduced-motion`: no heavy particles, no animated grain or glitches, no parallax, and no scroll/entrance animation. The static art remains available.
- Pause rendering when offscreen or when the tab is hidden. The CSS/static art remains if WebGL is unavailable.

## 06 / Archive and safety

- Every displayed link has a heading and a stable, sequential ID. Source order and repeats from the categorized file are retained; repeated URLs are marked `REPEAT`. Cross-source and later-source duplicates are skipped while their provenance is tracked.
- Risk levels are heuristic labels derived from the supplied headings/categories, not live scanning or a claim that a destination is harmful or safe.
- External navigation requires an explicit warning/confirmation. Use `noopener`, `noreferrer`, and `nofollow`; do not prefetch destinations. IRC addresses are reference-only and can be copied, not automatically opened by the site.
- Many supplied `.onion` addresses use obsolete 16-character formats; availability is unknown. Do not encourage credential entry, downloads, or payments.
- Explicit or potential child-exploitation references are withheld from the public dataset and are never linked.

## 07 / Source and implementation

- `theme.css`: tokens, fluid type scale, base rules, and utilities.
- `atmosphere.js`: reusable Three.js fog, dust/embers, grain/vignette, subtle bloom, and chromatic aberration.
- `src/archive.js`: searchable archive, risk filters, sequential display, and external-link confirmation.
- `public/archive-data.json`: sanitized import generated from both user-supplied files; no destinations are fetched during import.
- `layout.css` / `components.css`: section layout, specimen surfaces, progress rail, sound toggle, cursor and responsive controls.
- `src/specimens.js`: fictional specimen cards, filters, anatomy dialog and numbered progress.
- `assets/CREDITS.md`: imagery, procedural textures, and font licenses.

## Routed experience and Three.js

- The routed shell keeps the same header, live canvas, footer, and safety dialog across pages. Use `/specimens/:id` for each fictional subject; do not place every detail on one page.
- Canvas: fixed behind the page at `z-index:-1`. It must not intercept UI controls; scene raycasting is installed on the window and excludes controls. Main route panels remain translucent when 3D is enabled.
- The scene is an independently importable module with a documented API in `README.md`. GSAP is installed for the next prompt; current route entrances use CSS. No GSAP scroll scene timelines are defined in this version.
- `#scene-canvas` is not the visual fallback: every specimen has a unique optimized WebP. If WebGL is unavailable, details and specimen controls remain accessible and a reduced-motion notice is displayed.
- Three.js: ACES Filmic, sRGB, exposure `.85`, capped DPR 2, `FogExp2('#050507', .035)`, sparse cyan/red lights, custom bloom/grain/vignette, and instanced tunnel geometry. Prefer medium/low quality on weaker hardware.
- Use `/?scene=1` in development for progress, quality, particles, and glitch controls. Do not expose the harness in production.
