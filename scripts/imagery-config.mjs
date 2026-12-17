export const date = '2026-12-13';
export const standardNegative = 'text, letters, words, numbers, logo, brand, watermark, signature, people, face, hands, gore, blood, weapons, drugs, nudity, cartoon, anime, illustration, low resolution, blurry, oversaturated, bright daylight, lens flare overload, stock photo look, real website screenshot';
export const hardRules = 'No real brands, logos, trademarks, or real website screenshots. No readable text, URLs or UI copy. No people, faces, hands, or recognizable individuals. No gore, weapons, drugs, or illegal-product imagery. No real malware code, real credentials or real site layouts. Menace comes from atmosphere, decay and glitch, never graphic content. All imagery is fictional training material.';
export const style = 'cinematic dark-fantasy-meets-forensic-lab, photoreal, 35mm anamorphic lens, shallow depth of field, volumetric fog, wet surfaces, cold teal key light, single risk-color emergency accent, heavy shadows, subtle film grain, 8k detail, moody, ultra premium';
export const palette = { background:'#050507', teal:'#4b7f88', harmful:'#ff2e4d', suspicious:'#ffb020', 'verified-safe':'#2effc4' };
export const generator = { tool:'Arena image generation tool (generate_image)', model:'not disclosed by the tool', modelVersion:'not disclosed by the tool', terms:'Generator-specific model/version and license terms were not exposed by the tool; verify applicable Arena terms before commercial redistribution. No exclusivity is asserted.', nativeCandidates:2, nativeSeed:'not exposed or enforced by the tool; seed below is the reproducible local grading identifier and requested filename seed', license:'AI-generated; generator terms not disclosed (see assets/CREDITS.md)' };

const specimen = (id, slug, name, risk, seed, option, subject, alt) => ({id,slug,name,risk,seed,option,subject,alt,kind:'specimen',aspect:'16:10',width:1600,height:1000,mobileWidth:800,mobileHeight:500});
const environment = (slug, name, seed, option, subject, alt) => ({slug,name,seed,option,subject,alt,kind:'environment',aspect:'21:9',width:2560,height:1080,mobileWidth:1280,mobileHeight:540});

export const images = [
  specimen('001','phishing-clone','Phishing Clone','harmful',1234,1,'a cracked black monitor in an abandoned server room, screen showing an abstract distorted rectangular layout with melting glitch bands, a rusted fishing hook hanging from a cable in front of it, red emergency light, wet concrete floor reflections, fog','A cracked monitor with abstract glitch bands and a rusted fishing hook in a red-lit server room'),
  specimen('002','scam-marketplace','Scam Marketplace','harmful',2345,1,'an empty shop counter in a dark flooded warehouse, a wooden crate with a cracked padlock, flickering neon-less dim red glow, monitor above showing abstract glitch grid, floating dust, rain-streaked glass','An empty warehouse counter and a wooden crate beneath a red-glowing abstract monitor'),
  specimen('003','malware-host','Malware Host','harmful',3456,2,'a server rack overgrown with dark spiky crystalline growths, red status lights, cables like roots, one monitor displaying abstract corrupted pixel noise, thick fog, rust and condensation','A dark server rack overgrown with crystalline spikes and a red-lit monitor of abstract noise'),
  specimen('004','seized-site','Seized Site','suspicious',4567,1,'a black monitor wrapped in heavy steel chains and a large padlock, amber warning light, evidence-room shelves in background, dust in the beam, abstract striped hazard pattern with no readable text on screen','A chained black monitor with an abstract amber hazard pattern in an evidence room'),
  specimen('005','credential-harvester','Credential Harvester','harmful',5678,2,'an antique brass key dissolving into glowing red particles above a dark console, abstract keypad shapes, moody cold teal ambient light, smoke','A brass key dissolving into red particles above an abstract dark console'),
  specimen('006','fake-escrow','Fake Escrow','suspicious',6789,1,'a massive steel vault door slightly ajar and visibly cracked, amber light leaking through the gap, dust and sparks, concrete bunker, monitor showing abstract padlock-shaped glow without any text','A cracked steel vault door and an amber padlock-shaped glow in a concrete bunker'),
  specimen('007','counterfeit-storefront','Counterfeit Storefront','suspicious',7890,1,'a row of identical blank black monitors in a dim arcade-like hall, each showing a slightly different abstract glitch, amber glow, polished wet floor, eerie symmetry','Rows of identical dark monitors with abstract amber glitches reflected on a wet floor'),
  specimen('008','fake-support-page','Fake Support Page','suspicious',8901,1,'an old telephone headset resting on a dark desk, monitor showing an abstract chat bubble silhouette, amber desk lamp, empty office at night, dust in the air','An old telephone headset and an abstract amber chat silhouette on a dark office desk'),
  specimen('009','typosquat-clone','Typosquat Clone','harmful',9012,2,'two nearly identical dark monitors side by side, one pristine, one cracked and bleeding red light, mirror-like wet floor, fog, abstract shapes only, no text','Two dark monitors side by side, one cracked and glowing red, reflected in a wet floor'),
  specimen('010','ransom-page','Ransom Page','harmful',1012,1,'a lone dark monitor in a concrete room, slow red pulsing glow, a heavy chain-link cage around the desk, abstract countdown ring shape with no numbers, thick atmosphere','A red-glowing monitor inside a chain-link cage with an abstract ring and no numbers'),
  specimen('011','verified-control-official-portal','Verified Control: Official Portal','verified-safe',1123,1,'a clean dark monitor on a tidy desk in a calm forensic lab, soft green glow, intact padlock icon shape as abstract light, ordered cables, clear air, minimal and reassuring but still cinematic','A clean dark monitor with an abstract green padlock in a calm forensic lab'),
  specimen('012','verified-control-secure-login','Verified Control: Secure Login','verified-safe',1223,2,'a sleek black glass console with a steady green light ring, clean concrete room, a single shaft of cold light, calm and orderly, abstract shield shape glowing softly, no text','A sleek black glass console with an abstract green shield and a steady light ring'),
  environment('hero-tunnel','Hero tunnel',1324,1,'endless dark underground archive tunnel, curved concrete walls, wet floor with red emergency light reflections, volumetric fog, distant glowing monolith slabs, cinematic symmetry','A dark underground archive tunnel with wet concrete and a distant red light'),
  environment('briefing-bg','Briefing background',1425,1,'dark forensic lab corridor, glass walls, cold teal light, fog, empty, hyper-realistic','An empty glass-walled forensic corridor lit in cold teal'),
  environment('archive-bg','Archive background',1526,1,'rows of dark filing cabinets and monitors receding into fog, dust in light beams, cinematic','Rows of dark filing cabinets and monitors receding into fog'),
  environment('footer-bg','Footer background',1627,2,'a single faint light at the end of a long dark corridor, fog, minimal','A faint light at the far end of a long dark corridor'),
];

for (const image of images) {
  if (image.slug === 'briefing-bg') image.cleanup = 'remove a distant silhouette-like shape by inpainting from adjacent corridor pixels; preserve the red vanishing light';
  if (image.slug === 'archive-bg') image.cleanup = 'blur small monitor details to preserve abstract, unreadable screens';
  if (image.slug === 'footer-bg') image.cleanup = 'remove a distant silhouette-like shape by inpainting from adjacent corridor pixels; preserve the red vanishing light';
  if (image.id === '011') image.cleanup = 'soften tiny keyboard glyphs so they remain unreadable';
}

export const textureSets = [
  {slug:'concrete-wet',name:'Wet concrete',source:'Poly Haven / CC0',asset:'concrete_floor_worn_001',author:'Dimitrios Savva and Rico Cilliers',repo:'polyhaven-textures-concrete',path:'concrete_floor_worn_001',sourceUrl:'https://polyhaven.com/a/concrete_floor_worn_001',license:'CC0 1.0',maps:{albedo:'diff',normal:'nor_gl',roughness:'rough',ao:'ao'},format:'polyhaven',wet:true},
  {slug:'rusted-metal',name:'Rusted metal',source:'Poly Haven / CC0',asset:'rusty_metal_02',author:'Rob Tuytel',repo:'polyhaven-textures-metal',path:'rusty_metal_02',sourceUrl:'https://polyhaven.com/a/rusty_metal_02',license:'CC0 1.0',maps:{albedo:'diff',normal:'nor_gl',roughness:'rough',ao:'ao'},format:'polyhaven',seamBlend:.10},
  {slug:'black-glass',name:'Black glass',source:'Original procedural material',asset:'black-glass',author:'THE DESCENT project',repo:null,path:null,sourceUrl:null,license:'CC0 1.0 (original procedural work)',maps:{albedo:'procedural',normal:'procedural',roughness:'procedural',ao:'procedural'},format:'procedural',seed:1728},
  {slug:'cracked-asphalt',name:'Cracked asphalt',source:'ambientCG / CC0',asset:'Asphalt022',author:'ambientCG',repo:'ambientcg-materials-asphalt',path:'Asphalt022',sourceUrl:'https://ambientcg.com/view?id=Asphalt022',license:'CC0 1.0',maps:{albedo:'Color',normal:'NormalGL',roughness:'Roughness',ao:'AmbientOcclusion'},format:'ambientcg',seamBlend:.08},
  {slug:'corroded-steel-panel',name:'Corroded steel panel',source:'ambientCG / CC0',asset:'MetalPlates011',author:'ambientCG',repo:'ambientcg-materials-metal-plates',path:'MetalPlates011',sourceUrl:'https://ambientcg.com/view?id=MetalPlates011',license:'CC0 1.0',maps:{albedo:'Color',normal:'NormalGL',roughness:'Roughness',ao:'AmbientOcclusion'},format:'ambientcg',seamBlend:.10},
];

export function imageNames(image) {
  const stem = image.kind === 'specimen' ? `spec-${image.id}-${image.slug}_s${image.seed}` : `${image.slug}_s${image.seed}`;
  const folder = image.kind === 'specimen' ? 'specimens' : 'env';
  return { stem, source:`assets/source/imagery/${stem}.png`, file:image.kind === 'specimen' ? `/assets/img/${folder}/${stem}.webp` : `/assets/img/${folder}/${image.slug}.webp`, mobile:image.kind === 'specimen' ? `/assets/img/${folder}/${stem}-mobile.webp` : `/assets/img/${folder}/${image.slug}-mobile.webp`, avif:image.kind === 'environment' ? `/assets/img/${folder}/${image.slug}.avif` : null, mobileAvif:image.kind === 'environment' ? `/assets/img/${folder}/${image.slug}-mobile.avif` : null };
}

export function promptFor(image) {
  const risk = image.risk ? `${palette[image.risk]} risk glow` : 'single red emergency accent';
  return `${image.subject}; ${risk}; cold teal key; centered subject with generous negative space and dark edges; ${style}; ${image.aspect}. ${hardRules}`;
}

export function negativeFor() { return `${standardNegative}, real malware code, real credentials, real site layouts, readable UI, real website layout`; }
