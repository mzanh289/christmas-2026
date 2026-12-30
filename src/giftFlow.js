export function nextGiftPhase(phase) {
  if (phase === 'closed') return 'opening';
  return 'revealed';
}

export function nextJourneyStage(stage) {
  if (stage === 'gift') return 'opening';
  if (stage === 'opening') return 'tree';
  if (stage === 'tree') return 'letters';
  if (stage === 'letters') return 'heart';
  return 'heart';
}

