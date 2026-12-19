import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, stat } from 'node:fs/promises';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { homePage, briefingPage, archivePage, specimenCard, specimenPage } from '../src/pages.js';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('assets/manifest.json', root), 'utf8'));
const specimens = JSON.parse(await readFile(new URL('specimens.json', root), 'utf8'));
const publicFile = (file) => fileURLToPath(new URL(`public${file}`, root));

function ktxHeader(buffer) {
  return { magic:buffer.subarray(0,12).toString('hex'), width:buffer.readUInt32LE(20), height:buffer.readUInt32LE(24), levels:buffer.readUInt32LE(40), supercompression:buffer.readUInt32LE(44) };
}

test('manifest contains twelve unique seeded specimen assets and four environments', () => {
  assert.equal(manifest.assets.length, 16);
  assert.equal(manifest.images.length, 16);
  assert.equal(manifest.assets.filter((entry) => entry.kind === 'specimen').length, 12);
  assert.equal(manifest.assets.filter((entry) => entry.kind === 'environment').length, 4);
  assert.equal(new Set(manifest.assets.map((entry) => entry.seed)).size, 16);
  for (const entry of manifest.assets) {
    assert.ok(entry.prompt && entry.negativePrompt && entry.tool && entry.model && entry.license && entry.date);
    assert.match(entry.negativePrompt, /real website screenshot/);
    assert.match(entry.negativePrompt, /people, face, hands/);
    assert.equal(entry.nativeCandidates, 2);
    assert.ok([1,2].includes(entry.selectedNativeOption));
    assert.equal(entry.variations.length, 4);
    assert.equal(entry.variations.filter((variant) => variant.selected).length, 1);
    assert.equal(entry.variations.find((variant) => variant.selected).id, 'v1');
  }
});

test('specimen data copies and responsive/LQIP fields match the manifest', async () => {
  assert.deepEqual(specimens, JSON.parse(await readFile(new URL('data/specimens.json', root), 'utf8')));
  assert.deepEqual(specimens, JSON.parse(await readFile(new URL('public/data/specimens.json', root), 'utf8')));
  for (const specimen of specimens) {
    const entry = manifest.assets.find((item) => item.id === specimen.id);
    assert.equal(specimen.image, entry.file);
    assert.equal(specimen.imageMobile, entry.mobile);
    assert.equal(specimen.imagePlaceholder, entry.lqip);
    assert.equal(specimen.imageSeed, entry.seed);
    assert.equal(specimen.imageRisk, entry.risk);
    assert.match(specimen.image, new RegExp(`_s${entry.seed}\\.webp$`));
    assert.match(specimen.imageSrcset, /800w, .*1600w$/);
    assert.match(specimen.imagePlaceholder, /^data:image\/webp;base64,/);
    const placeholder = Buffer.from(specimen.imagePlaceholder.split(',')[1], 'base64');
    const meta = await sharp(placeholder).metadata();assert.equal(meta.width, 24);assert.equal(meta.height, 15);
  }
});

test('published imagery has exact dimensions, responsive variants and safe budgets', async () => {
  for (const entry of manifest.assets) {
    await access(publicFile(entry.file));await access(publicFile(entry.mobile));
    const full = await sharp(publicFile(entry.file)).metadata();const mobile = await sharp(publicFile(entry.mobile)).metadata();
    assert.equal(full.width, entry.width);assert.equal(full.height, entry.height);assert.equal(mobile.width, entry.mobileWidth);assert.equal(mobile.height, entry.mobileHeight);
    if (entry.kind === 'specimen') { assert.equal(full.width,1600);assert.equal(full.height,1000);assert.equal(mobile.width,800);assert.equal(mobile.height,500); }
    if (entry.kind === 'environment') {
      assert.equal(full.width,2560);assert.equal(full.height,1080);assert.equal(mobile.width,1280);assert.equal(mobile.height,540);
      assert.ok((await stat(publicFile(entry.file))).size < 250000);assert.ok((await stat(publicFile(entry.avif))).size < 250000);
      assert.equal((await sharp(publicFile(entry.avif)).metadata()).format,'heif');
    }
  }
  assert.ok(manifest.budget.firstScreenBytes < 4_000_000);
});

test('all four grade variations and 3x3 texture previews are present', async () => {
  for (const entry of manifest.assets) for (const variation of entry.variations) await access(new URL(variation.file, root));
  assert.equal(manifest.textures.length,5);
  for (const texture of manifest.textures) for (const preview of Object.values(texture.tiling)) {
    await access(new URL(preview, root));const meta=await sharp(fileURLToPath(new URL(preview,root))).metadata();assert.equal(meta.width,768);assert.equal(meta.height,768);
  }
  assert.equal(manifest.textures.find((texture)=>texture.slug==='corroded-steel-panel').asset,'MetalPlates011');
  for(const texture of manifest.textures)for(const resolution of ['1k','2k'])for(const map of ['albedo','normal','roughness','ao']){
    assert.ok(texture.seams[resolution][map].horizontal<=3,`${texture.slug}/${resolution}/${map} horizontal seam`);
    assert.ok(texture.seams[resolution][map].vertical<=3,`${texture.slug}/${resolution}/${map} vertical seam`);
  }
});

test('all PBR sets contain 1K and 2K Basis KTX2 maps with linear data and sRGB albedo', async () => {
  for (const texture of manifest.textures) {
    assert.equal(texture.colorSpace.albedo,'sRGB');assert.equal(texture.colorSpace.normal,'linear / OpenGL');assert.equal(texture.colorSpace.roughness,'linear');assert.equal(texture.colorSpace.ao,'linear');
    for (const [resolution,size] of [['1k',1024],['2k',2048]]) for (const map of ['albedo','normal','roughness','ao']) {
      const file=texture.files[resolution][map];const header=ktxHeader(await readFile(publicFile(file)));
      assert.equal(header.magic,'ab4b5458203230bb0d0a1a0a');assert.equal(header.width,size);assert.equal(header.height,size);assert.ok(header.levels>1);assert.equal(header.supercompression,1);
    }
  }
});

test('HTML asset wiring includes responsive sources, LQIP, lazy loading and the footer disclosure', async () => {
  const card=specimenCard(specimens[0]);assert.match(card,/srcset="[^"]+ 800w, [^"]+ 1600w"/);assert.match(card,/sizes="/);assert.match(card,/loading="eager"/);assert.match(card,/data:image\/webp;base64,/);
  const detail=specimenPage(specimens[0],0,12);assert.match(detail,/loading="eager"/);assert.match(detail,/fetchpriority="high"/);
  assert.match(homePage(),/type="image\/avif"/);assert.match(homePage(),/hero-tunnel\.webp/);assert.match(briefingPage(),/briefing-bg\.webp/);assert.match(archivePage(),/archive-bg\.webp/);
  const html=await readFile(new URL('index.html',root),'utf8');assert.match(html,/Imagery is fictional and AI-assisted\./);assert.match(html,/footer-bg\.webp/);
});
