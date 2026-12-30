import test from 'node:test';
import assert from 'node:assert/strict';
import { nextJourneyStage } from './giftFlow.js';
import { createTreeParticleData, createHeartParticleData, interpolateParticlePositions, scatterFromVelocity } from './treeParticles.js';

test('journey advances through tree, letters, and heart without decorate state', () => {
  assert.deepEqual(['gift','opening','tree','letters','heart'].map(nextJourneyStage), ['opening','tree','letters','heart','heart']);
});

test('tree and heart particle fields are deterministic, volumetric, and distinct', () => {
  const tree = createTreeParticleData(300, 44);
  const treeAgain = createTreeParticleData(300, 44);
  const heart = createHeartParticleData(300, 44);
  assert.deepEqual(tree.positions, treeAgain.positions);
  assert.ok(tree.positions.length > 900);
  assert.notDeepEqual(tree.positions, heart.positions);
  assert.ok(Math.max(...heart.positions.filter((_,i)=>i%3===2)) > 0.1);
});

test('particle interpolation blends actual coordinates and scatter responds to rotation speed', () => {
  const from = new Float32Array([0,0,0, 2,2,2]);
  const to = new Float32Array([2,4,6, 4,6,8]);
  assert.deepEqual([...interpolateParticlePositions(from,to,0.5)], [1,2,3,3,4,5]);
  assert.equal(scatterFromVelocity(0), 0);
  assert.ok(scatterFromVelocity(2) > scatterFromVelocity(0.1));
});
