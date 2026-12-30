import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RotateCcw } from 'lucide-react';
import { createHeartParticleData, createTreeParticleData, scatterFromVelocity } from './treeParticles.js';

const vertexShader = `
  attribute vec3 color;
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind;
  uniform float uTime;
  uniform float uHeart;
  varying vec3 vColor;
  varying float vGlow;
  void main() {
    vec3 p = position;
    float pulse = 1.0 + uHeart * (0.032 * sin(uTime * 2.15));
    p *= pulse;
    float orbiting = step(3.5, aKind);
    p.x += orbiting * sin(uTime * 0.68 + aPhase) * 0.13;
    p.y += orbiting * cos(uTime * 0.52 + aPhase * 1.3) * 0.11;
    vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = clamp(aSize * (142.0 / max(1.0, -viewPosition.z)), 1.2, 15.0);
    vColor = color;
    float blink = 0.69 + 0.31 * (0.5 + 0.5 * sin(uTime * (1.0 + fract(aPhase) * 1.8) + aPhase));
    float featured = step(1.5, aKind) * (1.0 - step(2.5, aKind));
    vGlow = blink + featured * 0.28;
  }
`;
const fragmentShader = `
  varying vec3 vColor;
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float core = 1.0 - smoothstep(0.08, 0.48, d);
    float halo = exp(-d * 8.0) * 0.22;
    float alpha = core + halo;
    if (alpha < 0.025) discard;
    gl_FragColor = vec4(vColor * vGlow * (core + halo * 1.4), alpha * 0.94);
  }
`;

function ParticleField({ mode, state, reducedMotion }) {
  const points = useRef();
  const material = useRef();
  const data = useMemo(() => mode === 'heart' ? createHeartParticleData() : createTreeParticleData(), [mode]);
  const positions = useMemo(() => new Float32Array(data.positions), [data]);
  const lastProgress = useRef(0);

  useFrame(({ clock }) => {
    if (!points.current || !material.current) return;
    const time = clock.elapsedTime;
    material.current.uniforms.uTime.value = time;
    material.current.uniforms.uHeart.value = mode === 'heart' && !reducedMotion ? 1 : 0;

    if (reducedMotion) {
      state.current.progress = 0;
    } else {
      state.current.velocity *= 0.91;
      const target = scatterFromVelocity(state.current.velocity);
      state.current.progress += (target - state.current.progress) * 0.18;
      if (Math.abs(state.current.velocity) < 0.002) {
        state.current.velocity = 0;
        state.current.progress *= 0.94;
        if (state.current.progress < 0.002) state.current.progress = 0;
      }
    }

    const spread = reducedMotion ? 0 : state.current.progress;
    if (Math.abs(spread - lastProgress.current) > 0.001) {
      const attr = points.current.geometry.attributes.position;
      for (let i = 0; i < positions.length; i += 3) {
        const phase = data.phases[i / 3];
        const x = data.positions[i], y = data.positions[i + 1], z = data.positions[i + 2];
        const ex = data.exploded[i], ey = data.exploded[i + 1], ez = data.exploded[i + 2];
        const angle = spread * (2.6 + (phase % 2.0)) + phase * 0.12;
        const bx = x + (ex - x) * spread;
        const by = y + (ey - y) * spread;
        const bz = z + (ez - z) * spread;
        const spiral = spread * (0.13 + 0.23 * Math.sin(phase));
        positions[i] = bx * Math.cos(angle) - bz * Math.sin(angle) + Math.cos(angle + phase) * spiral;
        positions[i + 1] = by + Math.sin(angle * 0.7 + phase) * spiral;
        positions[i + 2] = bx * Math.sin(angle) + bz * Math.cos(angle) + Math.sin(angle + phase) * spiral;
      }
      attr.needsUpdate = true;
      lastProgress.current = spread;
    }
    points.current.rotation.y = state.current.yaw + (reducedMotion ? 0 : Math.sin(time * 0.16) * 0.018);
    points.current.rotation.x = state.current.pitch + (mode === 'tree' ? -0.04 : 0.025);
  });

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uHeart: { value: 0 } }), []);
  return <points ref={points} frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
      <bufferAttribute attach="attributes-aSize" args={[data.sizes, 1]} />
      <bufferAttribute attach="attributes-aPhase" args={[data.phases, 1]} />
      <bufferAttribute attach="attributes-aKind" args={[data.kind, 1]} />
    </bufferGeometry>
    <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false} blending={2} />
  </points>;
}

export default function ParticleScene({ mode = 'tree', active = true, reducedMotion = false }) {
  const drag = useRef(null);
  const state = useRef({ yaw: 0, pitch: 0, velocity: 0, progress: 0 });
  const move = event => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    state.current.yaw += dx * 0.009;
    state.current.pitch = Math.max(-0.7, Math.min(0.7, state.current.pitch + dy * 0.006));
    state.current.velocity = dx * 0.035;
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const reset = () => { state.current.yaw = 0; state.current.pitch = 0; state.current.velocity = 0; state.current.progress = 0; };
  return <div className={`particle-scene mode-${mode} ${active ? '' : 'is-hidden'}`} onPointerDown={event => { drag.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture?.(event.pointerId); }} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
    <Canvas dpr={[1, 1.3]} camera={{ position: [0, 0, 8], fov: 42 }} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}>
      <ambientLight intensity={1} />
      <ParticleField mode={mode} state={state} reducedMotion={reducedMotion} />
    </Canvas>
    {active && <button className="particle-reset" onPointerDown={event => event.stopPropagation()} onClick={reset} aria-label="Đặt lại góc nhìn"><RotateCcw size={15}/><span>Đặt lại góc</span></button>}
    {active && mode === 'tree' && <div className="particle-label">Kéo để xoay · buông tay để ánh sáng hội tụ</div>}
  </div>;
}
