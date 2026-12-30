import test from 'node:test';
import assert from 'node:assert/strict';
import { createDragState, moveDrag, releaseDrag, stepInertia } from './treeDrag.js';

test('small pointer movement stays a click and does not rotate', () => {
  const state = createDragState(100, 100);
  const result = moveDrag(state, 104, 103, 400, 600);
  assert.equal(result.dragging, false);
  assert.deepEqual(result.rotation, { yaw: 0, pitch: 0 });
});

test('drag changes yaw and clamps pitch', () => {
  const state = createDragState(100, 100);
  const result = moveDrag(state, 180, 900, 400, 600);
  assert.equal(result.dragging, true);
  assert.ok(result.rotation.yaw > 0);
  assert.ok(result.rotation.pitch <= 0.55);
});

test('release produces damped inertia that eventually stops', () => {
  const state = createDragState(0, 0);
  moveDrag(state, 50, 0, 500, 500);
  releaseDrag(state);
  const first = stepInertia(state);
  assert.notEqual(first.yaw, 0);
  for (let i = 0; i < 180; i += 1) stepInertia(state);
  assert.equal(Math.abs(state.vYaw) < 0.0001, true);
});
