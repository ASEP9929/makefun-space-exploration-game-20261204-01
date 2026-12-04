// VIRELIA BELT SURVEY — state.js
// Creates and resets the game's mutable state. No rendering or input here.

import {
  FUEL_MAX, HULL_MAX, PLANETS, SHIP_START, STATION,
} from './config.js';

export function createState() {
  return {
    status: 'title', // title | playing | paused | won | lost
    time: 0, // mission seconds
    score: 0,
    ship: {
      x: SHIP_START.x, y: SHIP_START.y,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: FUEL_MAX, hull: HULL_MAX,
      thrusting: false, invulnerableUntil: 0,
    },
    cargo: { he3: 0, ti: 0, h2o: 0 },
    mined: { he3: 0, ti: 0, h2o: 0 },
    planets: PLANETS.map((p) => ({
      ...p, x: 0, y: 0, scanned: false, deposits: 4, angleNow: p.angle,
    })),
    targetId: null,
    scan: { planetId: null, progress: 0 }, // 0..1
    mine: { planetId: null, progress: 0 }, // 0..1
    docked: false,
    strandedTimer: 0,
    log: [],
    logSeq: 0,
    message: '',
    messageUntil: 0,
    flashes: [], // {x, y, text, color, until}
    camera: { x: SHIP_START.x, y: SHIP_START.y },
    station: { ...STATION },
  };
}

export function resetState(state) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

export function addLog(state, text, kind = 'info') {
  state.logSeq += 1;
  const entry = { seq: state.logSeq, t: state.time, text, kind };
  state.log.push(entry);
  if (state.log.length > 40) state.log.shift();
  return entry;
}

export function addFlash(state, x, y, text, color = '#ffe9a8') {
  state.flashes.push({ x, y, text, color, until: state.time + 2.2 });
}

export function setMessage(state, text, seconds = 3) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

export function catalogCount(state) {
  return state.planets.filter((p) => p.scanned).length;
}

export function planetById(state, id) {
  return state.planets.find((p) => p.id === id) ?? null;
}
