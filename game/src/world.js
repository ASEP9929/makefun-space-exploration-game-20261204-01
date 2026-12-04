// VIRELIA BELT SURVEY — world.js
// Deterministic generation of the Virelia system: starfield, asteroids, storms.
// A mulberry32 seeded RNG keeps the same system on every load.

import {
  ASTEROID_COUNT, STAR, STAR_COUNT, STORMS, WORLD_HEIGHT, WORLD_SEED,
  WORLD_WIDTH,
} from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildWorld() {
  const rand = mulberry32(WORLD_SEED);
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: rand() * WORLD_WIDTH,
      y: rand() * WORLD_HEIGHT,
      r: 0.6 + rand() * 1.6,
      twinkle: rand() * Math.PI * 2,
      depth: 0.3 + rand() * 0.7,
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    // Keep the belt out of the station's immediate neighbourhood.
    let x = rand() * WORLD_WIDTH;
    let y = rand() * WORLD_HEIGHT;
    let guard = 0;
    while (Math.hypot(x - STAR.x, y - STAR.y) < 420 && guard < 20) {
      x = rand() * WORLD_WIDTH;
      y = rand() * WORLD_HEIGHT;
      guard += 1;
    }
    asteroids.push({
      x, y,
      r: 10 + rand() * 22,
      vx: (rand() - 0.5) * 26,
      vy: (rand() - 0.5) * 26,
      rot: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 0.6,
      seed: rand() * 100,
    });
  }
  const storms = STORMS.map((s) => ({ ...s, phase: rand() * Math.PI * 2 }));
  return { stars, asteroids, storms, seed: WORLD_SEED };
}

// Advance drifting world pieces (asteroids, storms) by dt seconds.
export function stepWorld(world, dt) {
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 40) a.x = WORLD_WIDTH - 40;
    if (a.x > WORLD_WIDTH - 40) a.x = 40;
    if (a.y < 40) a.y = WORLD_HEIGHT - 40;
    if (a.y > WORLD_HEIGHT - 40) a.y = 40;
  }
  for (const s of world.storms) {
    s.phase += s.drift * dt;
    s.x += Math.cos(s.phase) * 6 * dt;
    s.y += Math.sin(s.phase * 0.7) * 6 * dt;
  }
}
