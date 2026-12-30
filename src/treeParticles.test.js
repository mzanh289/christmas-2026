import test from 'node:test';
import assert from 'node:assert/strict';
import { createTreeParticleData, TREE_PARTICLE_COUNT, PARTICLE_KIND } from './treeParticles.js';

test('tree particle cloud forms four tapered tiers with varied inner and outer depth', () => {
  const data = createTreeParticleData(TREE_PARTICLE_COUNT, 1);
  assert.ok(data.positions.length > TREE_PARTICLE_COUNT * 3);
  assert.equal(data.colors.length, data.positions.length);
  assert.equal(data.sizes.length, data.positions.length / 3);
  assert.equal(data.phases.length, data.sizes.length);
  assert.equal(data.tierCount, 4);
  assert.ok(data.tierCountByIndex.every(count => count > 500));
  for (let i = 0; i < TREE_PARTICLE_COUNT; i++) {
    const tier = data.tier[i], y = data.positions[i * 3 + 1];
    const local = (y + 4.65 / 2) - tier * (4.65 / 4);
    assert.ok(local >= 0 && local <= 4.65 / 4);
    assert.ok(data.sizes[i] > 0);
  }
});

test('tree decoration targets include garland, star, ornaments and orbit particles', () => {
  const data = createTreeParticleData(128, 3);
  for (const kind of [PARTICLE_KIND.GARLAND, PARTICLE_KIND.STAR, PARTICLE_KIND.ORNAMENT, PARTICLE_KIND.ORBIT]) assert.ok(data.kind.includes(kind));
});

test('particle targets are deterministic for a given seed', () => {
  const first = createTreeParticleData(64, 17), second = createTreeParticleData(64, 17);
  assert.deepEqual(first.positions, second.positions);
  assert.deepEqual(first.colors, second.colors);
  assert.deepEqual(first.exploded, second.exploded);
});
