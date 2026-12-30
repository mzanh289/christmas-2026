import test from 'node:test';
import assert from 'node:assert/strict';
import { createTreeParticleData, createHeartParticleData, PARTICLE_KIND } from './treeParticles.js';

test('tree target set includes dense tiered canopy, star, garland and orbit accents', () => {
  const data = createTreeParticleData(5000, 4);
  assert.ok(data.positions.length >= 15000);
  assert.ok(data.tierCount >= 4);
  assert.ok(data.kind.filter(kind => kind === PARTICLE_KIND.STAR).length >= 30);
  assert.ok(data.kind.filter(kind => kind === PARTICLE_KIND.GARLAND).length >= 100);
  assert.ok(data.kind.filter(kind => kind === PARTICLE_KIND.ORBIT).length >= 40);
  for (let tier = 0; tier < 4; tier++) assert.ok(data.tierCountByIndex[tier] > 100);
});

test('heart particles have visible depth and their own pink-white palette', () => {
  const data = createHeartParticleData(1200, 8);
  const z = Array.from({ length: data.positions.length / 3 }, (_, i) => data.positions[i * 3 + 2]);
  assert.ok(Math.max(...z) - Math.min(...z) > 0.5);
  assert.ok(data.colors.some((color, i) => i % 3 === 0 && color > .85));
  assert.ok(data.colors.some((color, i) => i % 3 === 2 && color > .75));
});
