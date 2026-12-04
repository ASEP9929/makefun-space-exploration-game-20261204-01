// VIRELIA BELT SURVEY — physics.js
// Ship thrust, drift, planet orbits, asteroid collisions, storm damage,
// fuel and hull rules. Pure simulation: no DOM, no drawing.

import {
  ASTEROID_HIT_DAMAGE, FUEL_THRUST_PER_SEC, MINE_RANGE, SCAN_RANGE,
  SHIP_DRAG, SHIP_MAX_SPEED, SHIP_RADIUS, SHIP_THRUST, STAR, STATION_DOCK_RANGE,
  STORM_HULL_PER_SEC, STRANDED_SECONDS,
} from './config.js';
import { addFlash, addLog, planetById, setMessage } from './state.js';

export function stepPlanets(state, dt) {
  for (const p of state.planets) {
    p.angleNow += p.speed * dt;
    p.x = STAR.x + Math.cos(p.angleNow) * p.orbit;
    p.y = STAR.y + Math.sin(p.angleNow) * p.orbit;
  }
}

export function distanceTo(state, planet) {
  return Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y) - planet.radius;
}

export function inScanRange(state, planet) {
  return distanceTo(state, planet) <= SCAN_RANGE;
}

export function inMineRange(state, planet) {
  return distanceTo(state, planet) <= MINE_RANGE;
}

export function dockedAtStation(state) {
  return Math.hypot(state.ship.x - state.station.x, state.ship.y - state.station.y)
    <= STATION_DOCK_RANGE;
}

export function stepShip(state, input, dt) {
  const ship = state.ship;
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  const mag = Math.hypot(ax, ay);
  ship.thrusting = false;
  if (mag > 0 && ship.fuel > 0) {
    ax /= mag; ay /= mag;
    ship.vx += ax * SHIP_THRUST * dt;
    ship.vy += ay * SHIP_THRUST * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - FUEL_THRUST_PER_SEC * dt);
    ship.thrusting = true;
  }
  // Gentle drag so the ship drifts to a stop instead of sliding forever.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // World bounds: soft bounce.
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 4770) { ship.x = 4770; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 3570) { ship.y = 3570; ship.vy = -Math.abs(ship.vy) * 0.5; }
  // Camera eases after the ship.
  state.camera.x += (ship.x - state.camera.x) * Math.min(1, 4 * dt);
  state.camera.y += (ship.y - state.camera.y) * Math.min(1, 4 * dt);
}

export function stepHazards(state, world, dt, sfx) {
  const ship = state.ship;
  // Asteroid impacts: damage, bounce, brief invulnerability.
  if (state.time > ship.invulnerableUntil) {
    for (const a of world.asteroids) {
      const d = Math.hypot(ship.x - a.x, ship.y - a.y);
      if (d < a.r + SHIP_RADIUS) {
        ship.hull = Math.max(0, ship.hull - ASTEROID_HIT_DAMAGE);
        ship.invulnerableUntil = state.time + 1;
        const push = Math.atan2(ship.y - a.y, ship.x - a.x);
        ship.vx += Math.cos(push) * 180;
        ship.vy += Math.sin(push) * 180;
        addFlash(state, ship.x, ship.y, `HULL -${ASTEROID_HIT_DAMAGE}`, '#ff6b6b');
        addLog(state, `Asteroid strike! Hull -${ASTEROID_HIT_DAMAGE}.`, 'danger');
        setMessage(state, 'Asteroid strike — hull damaged!', 2.5);
        sfx?.hit();
        break;
      }
    }
  }
  // Planet bump: no damage, just push the ship out of the body.
  for (const p of state.planets) {
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    const min = p.radius + SHIP_RADIUS;
    if (d < min && d > 0.01) {
      const push = Math.atan2(ship.y - p.y, ship.x - p.x);
      ship.x = p.x + Math.cos(push) * min;
      ship.y = p.y + Math.sin(push) * min;
      const outward = Math.cos(push) * ship.vx + Math.sin(push) * ship.vy;
      if (outward < 0) {
        ship.vx -= Math.cos(push) * outward * 1.6;
        ship.vy -= Math.sin(push) * outward * 1.6;
      }
    }
  }
  // Ion storms drain hull while the ship is inside one.
  for (const s of world.storms) {
    const dx = (ship.x - s.x) / s.rx;
    const dy = (ship.y - s.y) / s.ry;
    if (dx * dx + dy * dy < 1) {
      ship.hull = Math.max(0, ship.hull - STORM_HULL_PER_SEC * dt);
      if (Math.random() < dt * 0.5) {
        addFlash(state, ship.x, ship.y, 'ION STORM', '#c9a7ff');
      }
    }
  }
  // Stranded: no fuel and far from the station.
  if (ship.fuel <= 0 && !dockedAtStation(state)) {
    state.strandedTimer += dt;
    if (state.strandedTimer > STRANDED_SECONDS) {
      state.status = 'lost';
      state.lostReason = 'Stranded — fuel exhausted far from Haven Ring.';
      addLog(state, 'Mission lost: stranded without fuel.', 'danger');
    }
  } else {
    state.strandedTimer = 0;
  }
  if (ship.hull <= 0) {
    state.status = 'lost';
    state.lostReason = 'Hull destroyed. The Kestrel broke apart in the belt.';
    addLog(state, 'Mission lost: hull destroyed.', 'danger');
  }
}

export function nearestPlanet(state) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.planets) {
    const d = distanceTo(state, p);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function cycleTarget(state) {
  const unscanned = state.planets.filter((p) => !p.scanned);
  const pool = unscanned.length > 0 ? unscanned : state.planets;
  if (pool.length === 0) return;
  const idx = pool.findIndex((p) => p.id === state.targetId);
  state.targetId = pool[(idx + 1) % pool.length].id;
  const p = planetById(state, state.targetId);
  if (p) setMessage(state, `Target: ${p.name} — ${p.kind}`, 2.5);
}
