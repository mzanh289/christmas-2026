import test from 'node:test';
import assert from 'node:assert/strict';
import { nextGiftPhase } from './giftFlow.js';

test('opening a gift starts its reveal animation before the website is shown', () => {
  assert.equal(nextGiftPhase('closed'), 'opening');
  assert.equal(nextGiftPhase('opening'), 'revealed');
});

test('the revealed gift stays revealed on repeated transitions', () => {
  assert.equal(nextGiftPhase('revealed'), 'revealed');
});
