import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createDragState, moveDrag, releaseDrag, stepInertia } from './treeDrag.js';
import { createTreeParticleData, TREE_PARTICLE_COUNT } from './treeParticles.js';

const particleVertexShader = `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uSpin;
  uniform float uMotion;
  varying vec3 vColor;
  varying float vGlow;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float pulse = 0.5 + 0.5 * sin(uTime * (0.62 + aPhase * 0.035) + aPhase + position.y * 1.7);
    float spinWave = 0.5 + 0.5 * sin(aPhase * 1.7 + uTime * 0.35);
    vGlow = mix(0.08, pulse * 0.48 + spinWave * uSpin * 0.34, uMotion);
    vColor = aColor * (0.72 + vGlow);
    gl_PointSize = aSize * (5.2 / max(2.0, -mvPosition.z)) * (0.9 + pulse * 0.35 + uSpin * 0.12);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const particleFragmentShader = `
  varying vec3 vColor;
  varying float vGlow;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float radius = length(uv);
    float core = 1.0 - smoothstep(0.10, 0.50, radius);
    float halo = 1.0 - smoothstep(0.08, 0.50, radius);
    if (halo < 0.015) discard;
    vec3 color = vColor * (0.72 + core * 0.58 + vGlow * 0.22);
    float alpha = halo * (0.27 + core * 0.42 + vGlow * 0.22);
    gl_FragColor = vec4(color, alpha);
  }
`;

const garlandVertexShader = `
  uniform float uTime;
  uniform float uSpin;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 displaced = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;
const garlandFragmentShader = `
  uniform float uTime;
  uniform float uSpin;
  uniform float uMotion;
  varying vec2 vUv;
  void main() {
    float runner = 0.5 + 0.5 * sin(vUv.x * 6.28318 * 1.4 - uTime * 1.05 - uSpin * 2.1);
    vec3 champagne = vec3(0.83, 0.70, 0.43);
    vec3 moonlit = vec3(0.40, 0.70, 0.66);
    vec3 color = mix(champagne, moonlit, runner * 0.26);
    float shine = mix(0.38, 0.82, runner) * (0.9 + uSpin * 0.12 * uMotion);
    gl_FragColor = vec4(color * shine, 0.57 + runner * 0.22);
  }
`;

const cardPalette = ['#e7decf', '#83535a', '#d7d0df', '#c9dfd9', '#ead6ac'];
const ornamentPalette = ['#b48bbd', '#d29bab', '#73b4ae', '#d4b476', '#a35e6a', '#8eabb5'];

function ParticleTree({ reducedMotion, rotation }) {
  const points = useRef();
  const previousYaw = useRef(rotation.current.yaw);
  const spin = useRef(0);
  const geometry = useMemo(() => {
    const data = createTreeParticleData(TREE_PARTICLE_COUNT, 20261228);
    const value = new THREE.BufferGeometry();
    value.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    value.setAttribute('aColor', new THREE.BufferAttribute(data.colors, 3));
    value.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    value.setAttribute('aPhase', new THREE.BufferAttribute(data.phases, 1));
    return value;
  }, []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSpin: { value: 0 }, uMotion: { value: reducedMotion ? 0 : 1 } }), [reducedMotion]);
  useFrame(({ clock }) => {
    const deltaYaw = Math.abs(rotation.current.yaw - previousYaw.current);
    previousYaw.current = rotation.current.yaw;
    spin.current += (Math.min(1, deltaYaw * 4.8) - spin.current) * 0.09;
    uniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime;
    uniforms.uSpin.value = reducedMotion ? 0 : spin.current;
    if (points.current) points.current.rotation.y = 0;
  });
  return <points ref={points} position={[0, 0.34, 0]} geometry={geometry} frustumCulled={false}>
    <shaderMaterial vertexShader={particleVertexShader} fragmentShader={particleFragmentShader} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
  </points>;
}

function SpiralGarland({ curve, reducedMotion, rotation }) {
  const mesh = useRef();
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, 260, 0.018, 5, false), [curve]);
  const previousYaw = useRef(rotation.current.yaw);
  const spin = useRef(0);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSpin: { value: 0 }, uMotion: { value: reducedMotion ? 0 : 1 } }), [reducedMotion]);
  useFrame(({ clock }) => {
    const deltaYaw = Math.abs(rotation.current.yaw - previousYaw.current);
    previousYaw.current = rotation.current.yaw;
    spin.current += (Math.min(1, deltaYaw * 4.8) - spin.current) * 0.09;
    uniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime;
    uniforms.uSpin.value = reducedMotion ? 0 : spin.current;
    if (mesh.current) mesh.current.rotation.y = 0;
  });
  return <mesh ref={mesh} geometry={geometry}>
    <shaderMaterial vertexShader={garlandVertexShader} fragmentShader={garlandFragmentShader} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
  </mesh>;
}

function Star({ onActivate, active, reducedMotion }) {
  const star = useRef();
  const shape = useMemo(() => {
    const path = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const angle = Math.PI * 2 * i / 10 - Math.PI / 2;
      const radius = i % 2 === 0 ? 0.24 : 0.105;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      i === 0 ? path.moveTo(x, y) : path.lineTo(x, y);
    }
    path.closePath();
    return new THREE.ExtrudeGeometry(path, { depth: 0.075, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.018, bevelThickness: 0.018 });
  }, []);
  useFrame(({ clock }) => {
    if (!star.current) return;
    const target = active && !reducedMotion ? 1 + Math.sin(clock.elapsedTime * 2.6) * 0.09 : 1;
    star.current.scale.lerp(new THREE.Vector3(target, target, target), 0.12);
  });
  return <group position={[0, 5.14, 0]}>
    <mesh ref={star} geometry={shape} onClick={event => { event.stopPropagation(); onActivate(); }} onPointerOver={event => { event.stopPropagation(); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
      <meshStandardMaterial color="#f1d89a" metalness={0.42} roughness={0.27} emissive="#efca78" emissiveIntensity={active ? 1.9 : 1.25} />
    </mesh>
    <mesh><sphereGeometry args={[0.38, 16, 12]} /><meshBasicMaterial color="#efd99d" transparent opacity={0.075} depthWrite={false} /></mesh>
    <pointLight position={[0, 0, 0.22]} color="#f0d594" intensity={active ? 19 : 9} distance={3.3} decay={2} />
  </group>;
}

function Ornament({ position, color, index, onToggle, lightsOn, reducedMotion }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current && !reducedMotion) ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.15 + index) * 0.025);
  });
  return <mesh ref={ref} position={position} onClick={event => { event.stopPropagation(); onToggle(index); }} onPointerOver={event => { event.stopPropagation(); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <sphereGeometry args={[0.092, 16, 12]} /><meshPhysicalMaterial color={color} metalness={0.42} roughness={0.24} clearcoat={0.75} emissive={color} emissiveIntensity={lightsOn ? 0.16 : 0} />
  </mesh>;
}

function Light({ position, index, lit, onToggle, reducedMotion }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current && lit) ref.current.material.emissiveIntensity = reducedMotion ? 1.1 : 1.05 + Math.sin(clock.elapsedTime * 1.1 + index * 1.7) * 0.3;
  });
  return <mesh ref={ref} position={position} onClick={event => { event.stopPropagation(); onToggle(index); }} onPointerOver={event => { event.stopPropagation(); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color={lit ? '#f7e8bd' : '#68756b'} emissive={lit ? '#e8c976' : '#000000'} emissiveIntensity={lit ? 1.1 : 0} />
  </mesh>;
}

function Keepsake({ card, index, onOpen, canClick, reducedMotion }) {
  const ref = useRef();
  const angle = card.placement.angle;
  const height = card.placement.height;
  const radius = 1.86 * (1 - height / 5.25) + 0.13;
  const size = 0.74;
  const position = [Math.sin(angle) * radius, height + 0.2, Math.cos(angle) * radius];
  const rotation = [0, angle, Math.sin(index * 0.8) * 0.035];
  const fill = cardPalette[index % cardPalette.length];
  return <group ref={ref} position={position} rotation={rotation} scale={size} onClick={event => { event.stopPropagation(); if (canClick()) onOpen(card.id); }} onPointerOver={event => { event.stopPropagation(); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
    <mesh position={[0, -0.12, -0.015]}><boxGeometry args={[0.47, 0.62, 0.065]} /><meshStandardMaterial color="#927750" roughness={0.54} /></mesh>
    <mesh position={[0, -0.12, 0.024]}><planeGeometry args={[0.43, 0.58]} /><meshStandardMaterial color={fill} roughness={0.78} metalness={0.05} /></mesh>
    <mesh position={[0, 0.1, 0.034]}><planeGeometry args={[0.3, 0.012]} /><meshBasicMaterial color={index % 2 ? '#d6c18b' : '#986069'} /></mesh>
    <mesh position={[0, -0.13, 0.037]}><circleGeometry args={[0.04, 16]} /><meshBasicMaterial color={index % 2 ? '#eee1c6' : '#925864'} /></mesh>
    <mesh position={[0, 0.24, -0.005]}><torusGeometry args={[0.075, 0.012, 6, 14, Math.PI]} /><meshStandardMaterial color="#d8c489" metalness={0.45} /></mesh>
    <mesh position={[0, 0.31, -0.005]}><cylinderGeometry args={[0.007, 0.007, 0.13, 6]} /><meshStandardMaterial color="#c2ad72" /></mesh>
    {!reducedMotion && <mesh position={[0.18, 0.24, 0.01]}><sphereGeometry args={[0.015, 7, 6]} /><meshBasicMaterial color="#fff0c6" /></mesh>}
  </group>;
}

function OrbitDust({ reducedMotion }) {
  const ref = useRef();
  const geometry = useMemo(() => {
    const positions = new Float32Array(140 * 3);
    for (let i = 0; i < 140; i += 1) {
      const angle = i * 2.399963;
      const radius = 1.95 + (i % 7) * 0.085;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 0.3 + ((i * 37) % 420) / 100;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const value = new THREE.BufferGeometry();
    value.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return value;
  }, []);
  useFrame((_, delta) => { if (ref.current && !reducedMotion) ref.current.rotation.y += delta * 0.025; });
  return <points ref={ref} geometry={geometry} position={[0, 0.2, 0]}>
    <pointsMaterial color="#c5ded6" size={0.027} transparent opacity={0.45} depthWrite={false} sizeAttenuation />
  </points>;
}

function FirTree({ cards, lightsOn, litBulbs, onBulb, onOpen, onStar, starPower, dragRef, rotation, pointerActive, suppressClick, reducedMotion }) {
  const group = useRef();
  const cardCanClick = () => !suppressClick.current;
  const spiral = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 260; i += 1) {
      const t = i / 260;
      const y = t * 4.61;
      const r = 1.8 * (1 - t) + 0.025;
      const a = t * Math.PI * 8.2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y + 0.34, Math.sin(a) * r));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  const lights = useMemo(() => Array.from({ length: 28 }, (_, i) => {
    const t = (i + 0.35) / 28;
    const y = t * 4.48;
    const r = 1.78 * (1 - t) + 0.055;
    const angle = t * Math.PI * 8.2;
    return [Math.cos(angle) * r, y + 0.36, Math.sin(angle) * r];
  }), []);
  const ornaments = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const t = 0.14 + (i % 7) * 0.115;
    const angle = i * 2.399963;
    const r = 1.78 * (1 - t) + 0.075;
    return { position: [Math.cos(angle) * r, t * 4.48 + 0.36, Math.sin(angle) * r], color: ornamentPalette[i % ornamentPalette.length], index: i };
  }), []);
  useFrame(() => {
    if (!group.current) return;
    const next = pointerActive.current || reducedMotion ? rotation.current : stepInertia(dragRef.current);
    rotation.current = next;
    group.current.rotation.y += (next.yaw - group.current.rotation.y) * 0.3;
    group.current.rotation.x += (next.pitch - group.current.rotation.x) * 0.3;
  });
  return <group ref={group} rotation={[rotation.current.pitch, rotation.current.yaw, 0]}>
    <ParticleTree reducedMotion={reducedMotion} rotation={rotation} />
    <SpiralGarland curve={spiral} reducedMotion={reducedMotion} rotation={rotation} />
    <mesh position={[0, 0.34, 0]}><cylinderGeometry args={[0.12, 0.17, 0.62, 10]} /><meshStandardMaterial color="#644a38" roughness={0.9} /></mesh>
    <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.72, 0.82, 0.11, 32]} /><meshStandardMaterial color="#183126" roughness={0.9} /></mesh>
    {lights.map((position, i) => <Light key={i} position={position} index={i} lit={lightsOn && litBulbs[i % litBulbs.length]} onToggle={onBulb} reducedMotion={reducedMotion} />)}
    {ornaments.map(item => <Ornament key={item.index} {...item} lightsOn={lightsOn} onToggle={onBulb} reducedMotion={reducedMotion} />)}
    <Star onActivate={onStar} active={starPower} reducedMotion={reducedMotion} />
    <group position={[0, -0.02, 1.1]}>
      <mesh><boxGeometry args={[0.36, 0.3, 0.34]} /><meshPhysicalMaterial color="#7d4148" metalness={0.22} roughness={0.35} clearcoat={0.65} emissive="#6a2935" emissiveIntensity={0.32} /></mesh>
      <mesh position={[0, 0, 0.18]}><boxGeometry args={[0.055, 0.31, 0.012]} /><meshStandardMaterial color="#dec98f" metalness={0.4} /></mesh>
      <mesh position={[0, 0.155, 0]}><boxGeometry args={[0.36, 0.045, 0.36]} /><meshStandardMaterial color="#d7be7c" metalness={0.35} /></mesh>
      <pointLight position={[0, 0.45, 0.25]} color="#efcf82" intensity={2.4} distance={2.4} />
    </group>
    <OrbitDust reducedMotion={reducedMotion} />
    {cards.map((card, index) => <Keepsake key={card.id} card={card} index={index} onOpen={onOpen} canClick={cardCanClick} reducedMotion={reducedMotion} />)}
  </group>;
}

export default function TreeScene({ cards, lightsOn, litBulbs, onBulb, onOpen, onStar, starPower, reducedMotion = false, onReset }) {
  const wrapper = useRef();
  const dragRef = useRef(createDragState(0, 0));
  const rotation = useRef({ yaw: 0, pitch: 0 });
  const pointerActive = useRef(false);
  const suppressClick = useRef(false);
  const suppressionTimer = useRef(null);
  const updateDrag = event => {
    const bounds = wrapper.current?.getBoundingClientRect();
    if (!bounds) return;
    const result = moveDrag(dragRef.current, event.clientX, event.clientY, bounds.width, bounds.height);
    if (result.dragging) {
      pointerActive.current = true;
      suppressClick.current = true;
      rotation.current = result.rotation;
    }
  };
  const startDrag = event => {
    if (event.button !== undefined && event.button !== 0) return;
    dragRef.current = createDragState(event.clientX, event.clientY, rotation.current.yaw, rotation.current.pitch);
    pointerActive.current = true;
    wrapper.current?.querySelector('canvas')?.setPointerCapture?.(event.pointerId);
  };
  const finishDrag = event => {
    if (!pointerActive.current) return;
    updateDrag(event);
    pointerActive.current = false;
    releaseDrag(dragRef.current);
    if (reducedMotion) dragRef.current.vYaw = dragRef.current.vPitch = 0;
    if (suppressClick.current) {
      clearTimeout(suppressionTimer.current);
      suppressionTimer.current = setTimeout(() => { suppressClick.current = false; }, 180);
    }
  };
  const reset = () => {
    clearTimeout(suppressionTimer.current);
    suppressClick.current = false;
    pointerActive.current = false;
    dragRef.current = createDragState(0, 0);
    rotation.current = { yaw: 0, pitch: 0 };
    onReset?.();
  };
  return <div ref={wrapper} className="tree-canvas-shell" onPointerDown={startDrag} onPointerMove={event => { if (pointerActive.current) updateDrag(event); }} onPointerUp={finishDrag} onPointerCancel={finishDrag}>
    <Canvas dpr={[1, 1.35]} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }} camera={{ position: [0, 2.72, 9.5], fov: 36 }} onCreated={({ camera }) => camera.lookAt(0, 2.55, 0)} fallback={<div className="tree-webgl-fallback">Không thể hiển thị cây thông 3D trên thiết bị này.</div>}>
      <ambientLight intensity={1.05} color="#cad8d0" />
      <directionalLight position={[-3.5, 7, 4]} intensity={1.8} color="#fff0d1" />
      <pointLight position={[2.5, 3.8, 2.8]} intensity={13} distance={8} color="#78bcb1" />
      <pointLight position={[-2.6, 2.4, -1.5]} intensity={6} distance={7} color="#ab89ba" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><circleGeometry args={[2.45, 40]} /><meshStandardMaterial color="#101f19" roughness={1} /></mesh>
      <FirTree cards={cards} lightsOn={lightsOn} litBulbs={litBulbs} onBulb={onBulb} onOpen={onOpen} onStar={onStar} starPower={starPower} dragRef={dragRef} rotation={rotation} pointerActive={pointerActive} suppressClick={suppressClick} reducedMotion={reducedMotion} />
    </Canvas>
  </div>;
}
