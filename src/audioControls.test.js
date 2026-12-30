import test from 'node:test';
import assert from 'node:assert/strict';
import { toggleAudioPlayback } from './audioControls.js';

function createAudioStub(currentTime = 0) {
  return {
    paused: true,
    currentTime,
    playCalls: 0,
    pauseCalls: 0,
    play() {
      this.playCalls += 1;
      this.paused = false;
      return Promise.resolve();
    },
    pause() {
      this.pauseCalls += 1;
      this.paused = true;
    }
  };
}

test('pause invokes the media element and leaves it paused', async () => {
  const audio = createAudioStub(18.4);
  await toggleAudioPlayback(audio);
  assert.equal(audio.paused, false);

  await toggleAudioPlayback(audio);
  assert.equal(audio.paused, true);
  assert.equal(audio.pauseCalls, 1);
  assert.equal(audio.currentTime, 18.4);
});

test('play resumes the same track from its paused position', async () => {
  const audio = createAudioStub(42.75);
  await toggleAudioPlayback(audio);
  await toggleAudioPlayback(audio);
  await toggleAudioPlayback(audio);

  assert.equal(audio.playCalls, 2);
  assert.equal(audio.paused, false);
  assert.equal(audio.currentTime, 42.75);
});
