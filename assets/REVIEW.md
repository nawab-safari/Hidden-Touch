# Imagery review checklist

Use this for each of the 12 specimen images and four environment images. Reject and replace any image that fails a hard rule; do not try to hide readable text or recognizable people with a crop if the subject itself is unsafe.

- [ ] Fictional training material only; no real brand, logo, trademark, or real website screenshot.
- [ ] No readable text, URL, UI copy, real malware code, real credentials, or real website layout. Screen labels are HTML/canvas overlays only.
- [ ] No people, faces, hands, silhouettes that read as people, or recognizable individuals.
- [ ] No gore, blood, weapons, drugs, nudity, or illegal-product imagery. Menace is atmospheric only.
- [ ] Monitor content is abstract: glitch bands/grid/noise, hazard stripes, keypad shapes, padlock/chat/shield/ring silhouettes; no real UI.
- [ ] Subject matches the numbered prompt; centered composition, negative space, dark edges, cold teal key and the correct risk accent (red/amber/green).
- [ ] Photoreal, 35mm anamorphic feel, shallow depth of field, volumetric fog, wet surfaces, subtle grain; not cartoon/anime/stock/daylight/oversaturated.
- [ ] Specimen output is `1600×1000` WebP plus `800×500` mobile and a 24px blurred base64 LQIP. Background output is `2560×1080` WebP and AVIF, each under 250 KB.
- [ ] File is named with the requested seed; prompt, negative prompt, tool, model disclosure, seed, date, license status and selected option are in `manifest.json`.
- [ ] The shared grade is applied; any targeted cleanup is documented and does not introduce text or a recognizable subject.
- [ ] For PBR: 1K and 2K, albedo sRGB, normal OpenGL/linear, roughness/AO linear; inspect the 3×3 previews in `assets/tiling/` for seams and preserve source licenses.

## Current asset-specific checks

- `briefing-bg`: distant central silhouette-like shape removed using adjacent corridor pixels; the red vanishing light is preserved.
- `archive-bg`: small monitor details blurred to prevent readable text/UI; filing cabinets and atmosphere remain visible.
- `footer-bg`: distant central silhouette-like shape removed using adjacent corridor pixels; only the faint light remains recognizable.
- `011`: tiny keyboard glyphs softened so they are unreadable; the padlock remains abstract.
- `006`, `009`, `010`: imagery risk colors follow the supplied prompt list. Existing specimen names/categories/risk metadata are preserved; prompt risk is recorded separately as `imageRisk`.
- PBR tiling: native concrete has low edge contrast; rusted metal and corroded steel use a 10% opposite-edge feather, cracked asphalt uses 8%; the black-glass set is mathematically periodic. The same feather is applied to each native map and OpenGL normals are renormalized.
