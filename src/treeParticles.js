export const TREE_PARTICLE_COUNT = 3200;
export const TREE_PARTICLE_HEIGHT = 4.65;
export const TREE_PARTICLE_RADIUS = 1.8;
export const PARTICLE_KIND = Object.freeze({ FOLIAGE: 0, GARLAND: 1, STAR: 2, ORNAMENT: 3, ORBIT: 4 });

const treePalette = [[0.68,0.82,0.78],[0.25,0.78,0.82],[0.94,0.82,0.61],[0.91,0.62,0.74],[0.91,0.93,1]];
const heartPalette = [[1,.48,.68],[1,.76,.82],[1,.93,.96],[.92,.34,.68],[1,.64,.74]];
const TIER_COUNT = 4;
const EXTRA_TREE_PARTICLES = 260 + 72 + 48 + 120;
const EXTRA_HEART_PARTICLES = 120;

function randomFor(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
function allocate(total, seed) {
  return {
    random: randomFor(seed), positions: new Float32Array(total * 3),
    exploded: new Float32Array(total * 3), colors: new Float32Array(total * 3),
    sizes: new Float32Array(total), phases: new Float32Array(total),
    kind: new Uint8Array(total), tier: new Uint8Array(total),
  };
}
function paint(data, index, palette, kind, size, tier = 0) {
  const { random, colors, sizes, phases } = data;
  const color = palette[Math.floor(random() * palette.length)];
  const glow = 0.82 + random() * 0.35;
  colors.set(color.map(component => Math.min(1, component * glow)), index * 3);
  sizes[index] = size * (0.68 + random() * 0.72);
  phases[index] = random() * Math.PI * 2;
  data.kind[index] = kind;
  data.tier[index] = tier;
}
function addExplosionTargets(data) {
  const { random, positions, exploded } = data;
  for (let i = 0; i < data.sizes.length; i++) {
    const angle = random() * Math.PI * 2;
    const elevation = (random() - 0.5) * 2.8;
    const radius = 1.8 + random() * 3.2;
    const side = i % 2 ? 1 : -1;
    exploded.set([
      Math.cos(angle) * radius + side * 0.18,
      positions[i * 3 + 1] * 0.35 + elevation,
      Math.sin(angle) * radius,
    ], i * 3);
  }
  return data;
}

export function createTreeParticleData(count = TREE_PARTICLE_COUNT, seed = 1) {
  const total = count + EXTRA_TREE_PARTICLES;
  const data = allocate(total, seed);
  const { random, positions, tier } = data;
  const tierHeight = TREE_PARTICLE_HEIGHT / TIER_COUNT;
  const tierCounts = new Uint16Array(TIER_COUNT);

  // Four overlapping branch tiers create a readable stepped fir silhouette;
  // most particles sit in the canopy volume and a smaller group traces its edge.
  for (let i = 0; i < count; i++) {
    const level = Math.floor(random() * TIER_COUNT);
    const vertical = random();
    const angle = random() * Math.PI * 2;
    const baseRadius = TREE_PARTICLE_RADIUS * (1 - level * 0.185);
    const edge = baseRadius * (1 - 0.88 * vertical);
    const shell = random() < 0.38 ? 0.75 + random() * 0.24 : Math.sqrt(random()) * 0.88;
    const scallop = 1 + Math.cos(angle * 7 + level * 0.7) * 0.025;
    const radius = edge * shell * scallop;
    const y = -TREE_PARTICLE_HEIGHT / 2 + level * tierHeight + vertical * tierHeight;
    positions.set([Math.cos(angle) * radius, y, Math.sin(angle) * radius], i * 3);
    paint(data, i, treePalette, PARTICLE_KIND.FOLIAGE, 1.12 + (1 - vertical) * 0.35, level);
    tierCounts[level]++;
  }

  let index = count;
  // A particle garland winds down the four tiers in a continuous helix.
  const garlandCount = 260;
  for (let i = 0; i < garlandCount; i++, index++) {
    const progress = i / (garlandCount - 1);
    const y = TREE_PARTICLE_HEIGHT * progress - TREE_PARTICLE_HEIGHT / 2;
    const radius = TREE_PARTICLE_RADIUS * (1 - progress) * 0.93 + 0.07;
    const angle = progress * Math.PI * 10;
    positions.set([Math.cos(angle) * radius, y, Math.sin(angle) * radius], index * 3);
    paint(data, index, [[1,.84,.52],[.35,.85,.92],[1,.94,.78]], PARTICLE_KIND.GARLAND, 1.7);
  }
  // A five-point particle star sits just above the tip.
  const starCount = 72;
  for (let i = 0; i < starCount; i++, index++) {
    const angle = (i / starCount) * Math.PI * 2;
    const ray = i % 2 ? 0.13 + random() * 0.08 : 0.32 + random() * 0.06;
    positions.set([Math.cos(angle) * ray, TREE_PARTICLE_HEIGHT / 2 + Math.sin(angle) * ray, (random() - .5) * .1], index * 3);
    paint(data, index, [[1,.91,.66],[1,.98,.84]], PARTICLE_KIND.STAR, 2.2);
  }
  // Small spherical ornament clusters punctuate the boughs.
  const ornamentCount = 48;
  for (let i = 0; i < ornamentCount; i++, index++) {
    const level = i % TIER_COUNT;
    const vertical = .16 + random() * .62;
    const y = -TREE_PARTICLE_HEIGHT / 2 + level * tierHeight + vertical * tierHeight;
    const max = TREE_PARTICLE_RADIUS * (1 - level * .185) * (1 - .88 * vertical);
    const angle = random() * Math.PI * 2;
    const radius = max * (.93 + random() * .12);
    positions.set([Math.cos(angle) * radius, y, Math.sin(angle) * radius], index * 3);
    paint(data, index, [[1,.69,.73],[.98,.87,.62],[.73,.91,1]], PARTICLE_KIND.ORNAMENT, 2.35, level);
  }
  // Orbiting particles make the scene feel deep without separate meshes.
  const orbitCount = 120;
  for (let i = 0; i < orbitCount; i++, index++) {
    const angle = random() * Math.PI * 2;
    const radius = 1.95 + random() * .65;
    const y = (random() - .5) * 4.7;
    positions.set([Math.cos(angle) * radius, y, Math.sin(angle) * radius], index * 3);
    paint(data, index, [[.64,.9,1],[1,.86,.62],[1,.7,.83]], PARTICLE_KIND.ORBIT, .95);
  }
  addExplosionTargets(data);
  return { ...data, tierCount: TIER_COUNT, tierCountByIndex: Array.from(tierCounts) };
}

export function createHeartParticleData(count = TREE_PARTICLE_COUNT, seed = 7) {
  const total = count + EXTRA_HEART_PARTICLES;
  const data = allocate(total, seed);
  const { random, positions } = data;
  // The parametric outline is filled by varied radial shells and a deep z volume.
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const shapeScale = .30 + Math.sqrt(random()) * .70;
    const depth = (random() - .5) * 1.15 * (0.45 + shapeScale * .55);
    const x = 16 * Math.sin(angle) ** 3;
    const y = 13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
    positions.set([x * .13 * shapeScale, y * .13 * shapeScale, depth], i * 3);
    paint(data, i, heartPalette, PARTICLE_KIND.FOLIAGE, 1.2 + shapeScale * .45);
  }
  let index = count;
  for (let i = 0; i < EXTRA_HEART_PARTICLES; i++, index++) {
    const angle = random() * Math.PI * 2;
    const radius = 2.0 + random() * .65;
    const y = (random() - .5) * 3.7;
    positions.set([Math.cos(angle) * radius, y, Math.sin(angle) * radius], index * 3);
    paint(data, index, [[1,.56,.74],[1,.9,.96],[.98,.4,.73]], PARTICLE_KIND.ORBIT, .9);
  }
  return addExplosionTargets(data);
}

export function interpolateParticlePositions(from, to, progress) {
  const t = Math.max(0, Math.min(1, progress));
  const eased = t * t * (3 - 2 * t);
  const out = new Float32Array(from.length);
  for (let i = 0; i < from.length; i++) out[i] = from[i] + (to[i] - from[i]) * eased;
  return out;
}
export function scatterFromVelocity(velocity) {
  const speed = Math.min(1, Math.abs(velocity) / 1.6);
  return speed * speed * (3 - 2 * speed);
}
