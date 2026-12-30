import test from 'node:test';
import assert from 'node:assert/strict';
import { nextJourneyStage } from './giftFlow.js';
test('journey advances through gift, tree, letters, and heart', () => {
  assert.deepEqual(['gift','opening','tree','letters','heart'].map(nextJourneyStage), ['opening','tree','letters','heart','heart']);
});
