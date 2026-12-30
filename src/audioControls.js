export async function resumeAudio(audio) {
  if (!audio) return false;

  try {
    const result = audio.play();
    if (result && typeof result.then === 'function') await result;
    return true;
  } catch {
    return false;
  }
}

export async function toggleAudioPlayback(audio) {
  if (!audio) return false;

  if (!audio.paused) {
    audio.pause();
    return false;
  }

  return resumeAudio(audio);
}
