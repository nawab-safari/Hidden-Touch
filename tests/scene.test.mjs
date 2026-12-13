import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { CatmullRomCurve3 } from 'three';
import { clamp, createTunnelCurve, dwellProgress, specimenProgress } from '../src/scene/CameraRig.js';
import { resolveRoute } from '../src/router.js';

const specimens = JSON.parse(await readFile(new URL('../public/data/specimens.json', import.meta.url), 'utf8'));

test('camera dwell is bounded, symmetric, and nearly stops at each specimen', () => {
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(2), 1);
  assert.equal(clamp(Number.NaN), 0);
  assert.equal(dwellProgress(0, 12), 0);
  assert.equal(dwellProgress(1, 12), 1);
  const center = specimenProgress(3, 12);
  assert.equal(dwellProgress(center, 12), center);
  assert.ok(Math.abs(dwellProgress(center + .0001, 12) - center) < .00001);
  assert.ok(Math.abs(dwellProgress(center - .0001, 12) - center) < .00001);
  assert.equal(dwellProgress(.5, 0), .5);
});

test('the tunnel is a finite Catmull-Rom spline with normalized tangents', () => {
  const curve = createTunnelCurve();
  assert.ok(curve instanceof CatmullRomCurve3);
  for (let index = 0; index < 12; index++) {
    const progress = specimenProgress(index, 12);
    const point = curve.getPointAt(progress);
    const tangent = curve.getTangentAt(progress);
    assert.ok(point.toArray().every(Number.isFinite));
    assert.ok(Math.abs(tangent.length() - 1) < .00001);
  }
});

test('dedicated specimen and archive source/page routes resolve independently', () => {
  assert.deepEqual(resolveRoute('/specimens/001'), { name: 'specimen', nav: 'specimens', id: '001' });
  assert.deepEqual(resolveRoute('/archive/categorized/page/2'), { name: 'archive', nav: 'archive', source: 'categorized', page: 2 });
  assert.deepEqual(resolveRoute('/archive/page/3'), { name: 'archive', nav: 'archive', source: 'all', page: 3 });
  assert.equal(resolveRoute('/unknown').name, 'not-found');
});

test('all twelve fictional specimens have distinct, existing optimized artwork', async () => {
  assert.equal(new Set(specimens.map((specimen) => specimen.image)).size, 12);
  for (const specimen of specimens) {
    assert.ok(specimen.image.endsWith('.webp'));
    await access(new URL(`../public${specimen.image}`, import.meta.url));
  }
});
