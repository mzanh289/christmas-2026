const DRAG_THRESHOLD = 7;
const PITCH_LIMIT = 0.55;

export function createDragState(x, y, yaw = 0, pitch = 0) {
  return { startX: x, startY: y, lastX: x, lastY: y, dragging: false, yaw, pitch, vYaw: 0, vPitch: 0 };
}

export function moveDrag(state, x, y, width, height) {
  const total = Math.hypot(x - state.startX, y - state.startY);
  if (total >= DRAG_THRESHOLD) state.dragging = true;
  if (!state.dragging) return { dragging: false, rotation: { yaw: state.yaw, pitch: state.pitch } };
  const dx = x - state.lastX;
  const dy = y - state.lastY;
  const yawDelta = dx / Math.max(width, 1) * Math.PI * 1.7;
  const pitchDelta = dy / Math.max(height, 1) * 1.05;
  state.yaw += yawDelta;
  state.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, state.pitch + pitchDelta));
  state.vYaw = yawDelta;
  state.vPitch = pitchDelta;
  state.lastX = x;
  state.lastY = y;
  return { dragging: true, rotation: { yaw: state.yaw, pitch: state.pitch } };
}

export function releaseDrag(state) {
  state.vYaw *= 0.72;
  state.vPitch *= 0.72;
}

export function stepInertia(state) {
  if (Math.abs(state.vYaw) < 0.0001) state.vYaw = 0;
  if (Math.abs(state.vPitch) < 0.0001) state.vPitch = 0;
  if (state.vYaw || state.vPitch) {
    state.yaw += state.vYaw;
    state.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, state.pitch + state.vPitch));
    state.vYaw *= 0.94;
    state.vPitch *= 0.88;
  }
  return { yaw: state.yaw, pitch: state.pitch };
}

export const TREE_PITCH_LIMIT = PITCH_LIMIT;
