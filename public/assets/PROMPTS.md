# THE DESCENT — imagery style bible and prompts

All imagery is **fictional training material**. The scene, layout and animation are unchanged; these prompts describe assets only. The master PNGs are kept in `assets/source/imagery/`; published images are in `public/assets/img/` (served as `/assets/img/`).

## Hard rules — apply to every image

- No real brands, logos, trademarks, or real website screenshots.
- No readable text, URLs, UI copy, real malware code, real credentials, or real site layouts. Screen labels such as `SPECIMEN 017` are added later as HTML/canvas overlays in the site's mono font, never baked in.
- No people, faces, hands, or recognizable individuals.
- No gore, weapons, drugs, or illegal-product imagery. Menace comes from atmosphere, decay and glitch, not graphic content.
- Every monitor is fictional and displays only abstract shapes, patterns, rings, silhouettes or noise.

## Style bible

**Core:** cinematic dark-fantasy-meets-forensic-lab, photoreal, shot on a 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, cold teal key light, a single risk-color emergency accent, heavy shadows, subtle film grain, 8k detail, moody, ultra premium.

**Palette:** near-black `#050507`; cold teal-grey midtones; harmful/red `#ff2e4d`; suspicious/amber `#ffb020`; verified-safe/green `#2effc4`.

**Composition:** centered subject, generous negative space, dark edges that melt into the UI; specimen screens `16:10`, hero/backgrounds `21:9`, textures `1:1`.

## Prompt template

```text
[SUBJECT], [ENVIRONMENT], [LIGHTING in risk color], [CAMERA/LENS], [MATERIAL DETAILS], [MOOD], style bible: cinematic dark forensic-lab, photoreal, 35mm anamorphic, volumetric fog, film grain, [16:10 or 21:9]
```

## Standard negative prompt — append to every prompt

```text
text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot
```

For this project we also append: `real malware code, real credentials, real site layouts, readable UI, real website layout`.

## Variation and seed policy

The Arena image tool presents **two native candidates per prompt** and does not expose a model identifier/version or an enforceable generator seed. The selected native option is recorded in `manifest.json`. The requested filename seed is also the deterministic seed used for the local grade. The Sharp script produces **four reproducible grade variations** (`v1`–`v4`) from that selected master, and publishes `v1` for a consistent shared grade. These are post-processing variations, not four independent native generations. For a tool that accepts seeds, set the listed seed and generate four native variations; use the same negative prompt and select the best manually.

## 001 — Phishing Clone · HARMFUL / red · seed `1234`

**Prompt:** a cracked black monitor in an abandoned server room, screen showing an abstract distorted rectangular layout with melting glitch bands, a rusted fishing hook hanging from a cable in front of it, red emergency light, wet concrete floor reflections, fog; cold teal key, single `#ff2e4d` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 002 — Scam Marketplace · HARMFUL / red · seed `2345`

**Prompt:** an empty shop counter in a dark flooded warehouse, a wooden crate with a cracked padlock, flickering neon-less dim red glow, monitor above showing abstract glitch grid, floating dust, rain-streaked glass; cold teal key, single `#ff2e4d` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 003 — Malware Host · HARMFUL / red · seed `3456`

**Prompt:** a server rack overgrown with dark spiky crystalline growths, red status lights, cables like roots, one monitor displaying abstract corrupted pixel noise, thick fog, rust and condensation; cold teal key, single `#ff2e4d` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 004 — Seized Site · SUSPICIOUS / amber · seed `4567`

**Prompt:** a black monitor wrapped in heavy steel chains and a large padlock, amber warning light, evidence-room shelves in background, dust in the beam, abstract striped hazard pattern with no readable text on screen; cold teal key, single `#ffb020` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 005 — Credential Harvester · HARMFUL / red · seed `5678`

**Prompt:** an antique brass key dissolving into glowing red particles above a dark console, abstract keypad shapes, moody cold teal ambient light, smoke; single `#ff2e4d` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 006 — Fake Escrow · SUSPICIOUS / amber · seed `6789`

**Prompt:** a massive steel vault door slightly ajar and visibly cracked, amber light leaking through the gap, dust and sparks, concrete bunker, monitor showing abstract padlock-shaped glow without any text; cold teal key, single `#ffb020` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 007 — Counterfeit Storefront · SUSPICIOUS / amber · seed `7890`

**Prompt:** a row of identical blank black monitors in a dim arcade-like hall, each showing a slightly different abstract glitch, amber glow, polished wet floor, eerie symmetry; cold teal key, single `#ffb020` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 008 — Fake Support Page · SUSPICIOUS / amber · seed `8901`

**Prompt:** an old telephone headset resting on a dark desk, monitor showing an abstract chat bubble silhouette, amber desk lamp, empty office at night, dust in the air; cold teal key, single `#ffb020` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 009 — Typosquat Clone · HARMFUL / red · seed `9012`

**Prompt:** two nearly identical dark monitors side by side, one pristine, one cracked and bleeding red light, mirror-like wet floor, fog, abstract shapes only, no text; cold teal key, single `#ff2e4d` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 010 — Ransom Page · HARMFUL / red · seed `1012`

**Prompt:** a lone dark monitor in a concrete room, slow red pulsing glow, a heavy chain-link cage around the desk, abstract countdown ring shape with no numbers, thick atmosphere; cold teal key, single `#ff2e4d` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, heavy shadows, subtle film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 011 — Verified Control: Official Portal · VERIFIED-SAFE / green · seed `1123`

**Prompt:** a clean dark monitor on a tidy desk in a calm forensic lab, soft green glow, intact padlock icon shape as abstract light, ordered cables, clear air, minimal and reassuring but still cinematic; cold teal key, single `#2effc4` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, subtle volumetric fog, film grain, 8k detail, ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## 012 — Verified Control: Secure Login · VERIFIED-SAFE / green · seed `1223`

**Prompt:** a sleek black glass console with a steady green light ring, clean concrete room, a single shaft of cold light, calm and orderly, abstract shield shape glowing softly, no text; cold teal key, single `#2effc4` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, subtle volumetric fog, film grain, 8k detail, moody ultra premium, 16:10.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## hero-tunnel.webp · 21:9 · seed `1324`

**Prompt:** endless dark underground archive tunnel, curved concrete walls, wet floor with red emergency light reflections, volumetric fog, distant glowing monolith slabs, cinematic symmetry; cold teal key, single `#ff2e4d` accent; centered vanishing point, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, subtle film grain, 8k detail, moody ultra premium, 21:9.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## briefing-bg.webp · 21:9 · seed `1425`

**Prompt:** dark forensic lab corridor, glass walls, cold teal light, fog, empty, hyper-realistic; single distant `#ff2e4d` accent; centered vanishing point, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, subtle film grain, 8k detail, moody ultra premium, 21:9.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## archive-bg.webp · 21:9 · seed `1526`

**Prompt:** rows of dark filing cabinets and monitors receding into fog, dust in light beams, cinematic; cold teal key, single dim `#ff2e4d` accent; centered, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, subtle film grain, 8k detail, moody ultra premium, 21:9.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## footer-bg.webp · 21:9 · seed `1627`

**Prompt:** a single faint light at the end of a long dark corridor, fog, minimal; cold teal key, single distant `#ff2e4d` accent; centered vanishing point, generous negative space, dark edges; cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, subtle film grain, 8k detail, moody ultra premium, 21:9.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout.

## Seamless PBR texture prompts (AI fallback only)

Prefer CC0 source sets. The project uses Poly Haven for wet concrete and rusted metal, ambientCG for cracked asphalt and corroded steel panel, and an original procedural black-glass set. If generating an alternative with AI, use the following prompt and derive OpenGL normal, roughness and AO maps with Materialize or a Substance-style tool; verify by repeating 3×3.

**Wet Concrete prompt:** seamless tileable wet concrete texture, top-down flat lighting, 1:1, no shadows, no perspective.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout, perspective, cast shadows, visible seams.

**Rusted Metal prompt:** seamless tileable rusted metal texture, top-down flat lighting, 1:1, no shadows, no perspective.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout, perspective, cast shadows, visible seams.

**Black Glass prompt:** seamless tileable black glass texture, top-down flat lighting, 1:1, no shadows, no perspective.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout, perspective, cast shadows, visible seams.

**Cracked Asphalt prompt:** seamless tileable cracked asphalt texture, top-down flat lighting, 1:1, no shadows, no perspective.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout, perspective, cast shadows, visible seams.

**Corroded Steel Panel prompt:** seamless tileable corroded steel panel texture, top-down flat lighting, 1:1, no shadows, no perspective.

**Negative:** text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot, real malware code, real credentials, real site layouts, readable UI, real website layout, perspective, cast shadows, visible seams.


## Naming and exports

- Specimen: `spec-[id]-[slug]_s[seed].webp` (example `spec-001-phishing-clone_s1234.webp`). Mobile: `spec-[id]-[slug]_s[seed]-mobile.webp`.
- Environments: `hero-tunnel.webp`, `briefing-bg.webp`, `archive-bg.webp`, `footer-bg.webp`; AVIF and 1280-wide mobile variants are adjacent.
- Textures: `/assets/tex/[set]/{albedo,normal,roughness,ao}.ktx2` (1K); `/assets/tex/[set]/2k/{albedo,normal,roughness,ao}.ktx2` (2K).
- Specimens: `1600×1000` WebP quality about 80; `800×500` mobile; 24px-wide blurred WebP LQIP encoded as base64 in the manifest and specimen data.
- Backgrounds: `2560×1080` WebP and AVIF under 250 KB each; `1280×540` mobile versions.
- Shared grade: 10% desaturation, slight black crush, teal shadows, subtle seeded grain and 15% edge darkening. Screen labels remain HTML/canvas overlays.
- First-screen image budget: under 4 MB, including the hero, first three mobile specimen textures, live 1K tunnel maps and Basis transcoder. The manifest reports the measured estimate.
