import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, chamberIndex, mapDwellProgress, sequenceDistance, velocityEffects, fogDensity } from '../src/anim/math.js';

const ease = (value) => value < .5 ? 2 * value * value : 1 - ((-2 * value + 2) ** 2) / 2;

test('animation progress is bounded and chamber indexing is stable at boundaries', () => {
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(2), 1);
  assert.equal(clamp(Number.NaN), 0);
  assert.equal(chamberIndex(0, 12), 0);
  assert.equal(chamberIndex(1 / 12, 12), 1);
  assert.equal(chamberIndex(1, 12), 11);
  assert.equal(chamberIndex(.5, 0), -1);
});

test('dwell proxy preserves chamber centers and endpoints', () => {
  assert.equal(mapDwellProgress(0, 12, ease), 0);
  assert.equal(mapDwellProgress(1, 12, ease), 1);
  assert.equal(mapDwellProgress(.5, 0, ease), .5);
  for (let index = 0; index < 12; index++) {
    const center = (index + .5) / 12;
    assert.ok(Math.abs(mapDwellProgress(center, 12, ease) - center) < 1e-9);
    assert.equal(chamberIndex(mapDwellProgress(center, 12, ease), 12), index);
  }
});

test('sequence distance budgets are generous on desktop and shorter on mobile', () => {
  assert.equal(sequenceDistance(12, 900), 12960);
  assert.equal(sequenceDistance(12, 844, true), 7292.16);
  assert.ok(sequenceDistance(12, 844, true) < sequenceDistance(12, 844));
});

test('velocity maps to bounded particle, bloom, and depth effects', () => {
  assert.deepEqual(velocityEffects(0), { speed: 1, bloom: .4, depth: 0 });
  assert.deepEqual(velocityEffects(1800), { speed: 2, bloom: .68, depth: .22 });
  assert.deepEqual(velocityEffects(-1800), velocityEffects(1800));
  assert.deepEqual(velocityEffects(Number.NaN), velocityEffects(0));
});

test('fog is denser between chambers and lower inside them', () => {
  assert.equal(fogDensity(.5 / 12, 12), .035);
  assert.ok(Math.abs(fogDensity(1 / 12, 12) - .043) < 1e-12);
  assert.equal(fogDensity(.5, 0), .035);
});
