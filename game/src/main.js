// VIRELIA BELT SURVEY — main.js
// Game loop, scan / mine / refuel rules, HUD updates, overlays and the
// screenshot scenes. Wires config, state, world, physics, render, input, audio.

import {
  FUEL_MAX, FUEL_SCAN_COST, HULL_MAX, MINE_SECONDS, MINE_YIELD_MAX,
  MINE_YIELD_MIN, QUOTAS, REFUEL_PER_SEC, REPAIR_PER_SEC, RESOURCES,
  SCAN_SECONDS, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { addFlash, addLog, catalogCount, createState, planetById, resetState, setMessage } from './state.js';
import { buildWorld, stepWorld } from './world.js';
import {
  cycleTarget, dockedAtStation, inMineRange, inScanRange, nearestPlanet,
  stepHazards, stepPlanets, stepShip,
} from './physics.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createSfx } from './audio.js';

const $ = (id) => document.getElementById(id);

const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const state = createState();
const world = buildWorld();
const input = createInput(canvas);
const sfx = createSfx();

let lastTs = 0;
let refuelHeld = false;
let mineButtonHeld = false;
let scanButtonHeld = false;

// ------------------------------------------------------------ mission flow

function startMission() {
  resetState(state);
  stepPlanets(state, 0);
  state.status = 'playing';
  state.ship.x = 2400;
  state.ship.y = 1780;
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
  addLog(state, 'Mission start: SSV Kestrel departed Haven Ring.', 'info');
  addLog(state, 'Objective: scan all 6 worlds, fill the cargo quotas.', 'info');
  setMessage(state, 'Survey the Virelia belt — scan all 6 worlds!', 4);
  hideOverlay();
  sfx.unlock();
}

function endMission(won, reason) {
  state.status = won ? 'won' : 'lost';
  if (won) {
    addLog(state, `Catalog complete! Mission accomplished in ${fmtTime(state.time)}.`, 'good');
    sfx.win();
  } else {
    state.lostReason = reason;
    sfx.lose();
  }
  showOverlay();
}

function checkWin() {
  if (state.status !== 'playing') return;
  const done = catalogCount(state) === 6
    && state.cargo.he3 >= QUOTAS.he3
    && state.cargo.ti >= QUOTAS.ti
    && state.cargo.h2o >= QUOTAS.h2o;
  if (done) endMission(true);
}

// ------------------------------------------------------------ scan & mine

function completeScan(planet) {
  planet.scanned = true;
  state.score += 100;
  state.scan = { planetId: null, progress: 0 };
  addLog(state, `SCANNED ${planet.name} — ${planet.kind}. ${planet.discovery}`, 'good');
  addFlash(state, planet.x, planet.y, '✓ DISCOVERED', '#7dff9a');
  setMessage(state, `${planet.name} catalogued! ${planet.discovery}`, 4);
  sfx.discovered();
  checkWin();
}

function stepScan(dt) {
  const target = state.targetId ? planetById(state, state.targetId) : null;
  const want = (input.scanHeld || scanButtonHeld)
    && target && !target.scanned && inScanRange(state, target)
    && state.ship.fuel >= FUEL_SCAN_COST;
  if (want) {
    if (state.scan.planetId !== target.id) {
      state.scan = { planetId: target.id, progress: 0 };
      sfx.scan();
    }
    state.scan.progress += dt / SCAN_SECONDS;
    if (state.scan.progress >= 1) {
      state.ship.fuel = Math.max(0, state.ship.fuel - FUEL_SCAN_COST);
      completeScan(target);
    }
  } else {
    if (state.scan.planetId) state.scan = { planetId: null, progress: 0 };
    if ((input.scanHeld || scanButtonHeld) && target && target.scanned) {
      setMessage(state, `${target.name} is already in the catalog.`, 1.5);
    } else if ((input.scanHeld || scanButtonHeld) && target && !inScanRange(state, target)) {
      setMessage(state, 'Too far to scan — fly closer to the target.', 1.5);
    }
  }
}

function completeMine(planet) {
  const res = RESOURCES[planet.resource];
  const yieldAmt = MINE_YIELD_MIN
    + Math.floor(Math.random() * (MINE_YIELD_MAX - MINE_YIELD_MIN + 1));
  planet.deposits -= 1;
  state.cargo[planet.resource] += yieldAmt;
  state.mined[planet.resource] += yieldAmt;
  state.score += 25;
  state.mine = { planetId: null, progress: 0 };
  addLog(state, `MINED +${yieldAmt} ${res.label} on ${planet.name} (${planet.deposits} deposits left).`, 'good');
  addFlash(state, planet.x, planet.y, `+${yieldAmt} ${res.short}`, res.color);
  sfx.haul();
  checkWin();
}

function stepMine(dt) {
  const target = state.targetId ? planetById(state, state.targetId) : null;
  const want = (input.mineHeld || mineButtonHeld)
    && target && target.deposits > 0 && inMineRange(state, target);
  if (want) {
    if (state.mine.planetId !== target.id) {
      state.mine = { planetId: target.id, progress: 0 };
      sfx.mine();
    }
    state.mine.progress += dt / MINE_SECONDS;
    if (state.mine.progress >= 1) completeMine(target);
  } else {
    if (state.mine.planetId) state.mine = { planetId: null, progress: 0 };
    if ((input.mineHeld || mineButtonHeld) && target && target.deposits <= 0) {
      setMessage(state, `${target.name} is mined out — find another world.`, 1.5);
    } else if ((input.mineHeld || mineButtonHeld) && target && !inMineRange(state, target)) {
      setMessage(state, 'Too far to mine — close in on the target.', 1.5);
    }
  }
}

function stepDock(dt) {
  const was = state.docked;
  state.docked = dockedAtStation(state);
  if (state.docked && !was) {
    addLog(state, 'Docked at Haven Ring. Refuelling and repairs available.', 'info');
    setMessage(state, 'Docked at Haven Ring — hold R to refuel + repair.', 3);
    sfx.dock();
  }
  if (state.docked && refuelHeld) {
    state.ship.fuel = Math.min(FUEL_MAX, state.ship.fuel + REFUEL_PER_SEC * dt);
    state.ship.hull = Math.min(HULL_MAX, state.ship.hull + REPAIR_PER_SEC * dt);
  }
}

// ------------------------------------------------------------ input

function handleClick() {
  const c = input.click;
  if (!c || c.consumed) return;
  c.consumed = true;
  const worldX = c.x - VIEW_WIDTH / 2 + state.camera.x;
  const worldY = c.y - VIEW_HEIGHT / 2 + state.camera.y;
  // Clicking a planet targets it.
  let best = null;
  let bestD = Infinity;
  for (const p of state.planets) {
    const d = Math.hypot(worldX - p.x, worldY - p.y);
    if (d < p.radius + 24 && d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    state.targetId = best.id;
    setMessage(state, `Target: ${best.name} — ${best.kind} · ${RESOURCES[best.resource].label}`, 2.5);
    return;
  }
  // Clicking the station targets it for docking.
  if (Math.hypot(worldX - state.station.x, worldY - state.station.y) < 70) {
    setMessage(state, 'Haven Ring — fly in close to dock, then hold R.', 2.5);
  }
}

input.onKey = (code) => {
  if (code === 'Enter') {
    if (state.status === 'title' || state.status === 'won' || state.status === 'lost') {
      startMission();
    }
    return;
  }
  if (state.status !== 'playing') return;
  if (code === 'KeyR') refuelHeld = true;
  if (code === 'Tab') cycleTarget(state);
  if (code === 'KeyP') {
    state.status = 'paused';
    showOverlay();
  }
};

window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyR') refuelHeld = false;
});

// ------------------------------------------------------------ HUD

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function barColor(frac) {
  return frac > 0.5 ? '#7dff9a' : frac > 0.25 ? '#ffb454' : '#ff6b6b';
}

function updateHud() {
  const ship = state.ship;
  $('fuelBar').style.width = `${ship.fuel}%`;
  $('fuelBar').style.background = barColor(ship.fuel / FUEL_MAX);
  $('fuelText').textContent = `FUEL ${Math.round(ship.fuel)}`;
  $('hullBar').style.width = `${ship.hull}%`;
  $('hullBar').style.background = barColor(ship.hull / HULL_MAX);
  $('hullText').textContent = `HULL ${Math.round(ship.hull)}`;
  $('cargoHe3').textContent = `${state.cargo.he3}/${QUOTAS.he3}`;
  $('cargoTi').textContent = `${state.cargo.ti}/${QUOTAS.ti}`;
  $('cargoH2o').textContent = `${state.cargo.h2o}/${QUOTAS.h2o}`;
  $('clockText').textContent = fmtTime(state.time);
  $('scoreText').textContent = String(state.score);
  $('catalogText').textContent = `${catalogCount(state)}/6`;
  const target = state.targetId ? planetById(state, state.targetId) : null;
  if (target) {
    const dist = Math.round(Math.hypot(ship.x - target.x, ship.y - target.y));
    const res = RESOURCES[target.resource];
    $('targetName').textContent = `${target.name} — ${target.kind}`;
    $('targetInfo').textContent = `${res.label} · ${target.deposits} deposits · ${dist} km`
      + (target.scanned ? ' · ✓ catalogued' : ' · unscanned');
  } else {
    $('targetName').textContent = 'No target — click a planet';
    $('targetInfo').textContent = 'Tab cycles to the next unscanned world';
  }
  const missing = [];
  if (state.cargo.he3 < QUOTAS.he3) missing.push(`He-3 ${state.cargo.he3}/${QUOTAS.he3}`);
  if (state.cargo.ti < QUOTAS.ti) missing.push(`Ti ${state.cargo.ti}/${QUOTAS.ti}`);
  if (state.cargo.h2o < QUOTAS.h2o) missing.push(`H2O ${state.cargo.h2o}/${QUOTAS.h2o}`);
  $('objectiveText').textContent = catalogCount(state) < 6
    ? `Scan ${6 - catalogCount(state)} more world${6 - catalogCount(state) === 1 ? '' : 's'} for the catalog`
    : `Catalog complete — mine: ${missing.join(' · ')}`;
  const logEl = $('logList');
  const html = state.log.slice(-9).map((e) => {
    const cls = e.kind === 'good' ? 'log-good' : e.kind === 'danger' ? 'log-danger' : '';
    return `<div class="log-line ${cls}"><span class="log-time">${fmtTime(e.t)}</span> ${e.text}</div>`;
  }).join('');
  if (logEl.dataset.rendered !== html) {
    logEl.innerHTML = html;
    logEl.dataset.rendered = html;
  }
  $('btnScan').disabled = !(target && !target.scanned && inScanRange(state, target));
  $('btnMine').disabled = !(target && target.deposits > 0 && inMineRange(state, target));
  $('btnRefuel').disabled = !state.docked;
}

// ------------------------------------------------------------ overlays

function showOverlay() {
  const ov = $('overlay');
  ov.classList.remove('hidden');
  if (state.status === 'title') {
    $('overlayTitle').textContent = 'VIRELIA BELT SURVEY';
    $('overlayBody').innerHTML = 'Pilot the survey ship <b>SSV Kestrel</b> through the Virelia system.<br>'
      + 'Scan all <b>6 worlds</b>, mine <b>Helium-3 · Titanium · Water</b> to quota,<br>'
      + 'and bring the catalog home. Watch your fuel — and the asteroids.';
    $('overlayBtn').textContent = '▶ LAUNCH MISSION';
  } else if (state.status === 'paused') {
    $('overlayTitle').textContent = 'PAUSED';
    $('overlayBody').textContent = 'Press P to resume the survey.';
    $('overlayBtn').textContent = '▶ RESUME';
  } else if (state.status === 'won') {
    $('overlayTitle').textContent = 'CATALOG COMPLETE!';
    $('overlayBody').innerHTML = `All 6 worlds surveyed in <b>${fmtTime(state.time)}</b>.<br>`
      + `Cargo: He-3 ${state.cargo.he3} · Ti ${state.cargo.ti} · H2O ${state.cargo.h2o} · Score ${state.score}<br>`
      + 'The Virelia belt is charted. The Cartographers thank you, pilot.';
    $('overlayBtn').textContent = '↻ FLY AGAIN';
  } else if (state.status === 'lost') {
    $('overlayTitle').textContent = 'MISSION LOST';
    $('overlayBody').textContent = state.lostReason || 'The Kestrel did not come home.';
    $('overlayBtn').textContent = '↻ TRY AGAIN';
  }
}

function hideOverlay() {
  $('overlay').classList.add('hidden');
}

$('overlayBtn').addEventListener('click', () => {
  sfx.unlock();
  if (state.status === 'paused') {
    state.status = 'playing';
    hideOverlay();
  } else {
    startMission();
  }
});
$('btnScan').addEventListener('click', () => { scanButtonHeld = true; setTimeout(() => { scanButtonHeld = false; }, 1600); });
$('btnMine').addEventListener('mousedown', () => { mineButtonHeld = true; });
$('btnMine').addEventListener('mouseup', () => { mineButtonHeld = false; });
$('btnMine').addEventListener('mouseleave', () => { mineButtonHeld = false; });
$('btnRefuel').addEventListener('mousedown', () => { refuelHeld = true; });
$('btnRefuel').addEventListener('mouseup', () => { refuelHeld = false; });
$('btnRefuel').addEventListener('mouseleave', () => { refuelHeld = false; });
$('btnSound').addEventListener('click', () => {
  const on = sfx.toggle();
  $('btnSound').textContent = on ? '🔊 Sound on' : '🔇 Sound off';
});

// ------------------------------------------------------------ screenshot scenes

function applyScene(scene) {
  startMission();
  if (scene === 'survey') {
    // Mid-play: Kestrel closing on Nerith, cargo half full, log already busy.
    const nerith = planetById(state, 'nerith');
    const veyl = planetById(state, 'veyl');
    state.ship.x = nerith.x - 420;
    state.ship.y = nerith.y - 220;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = Math.atan2(220, 420);
    state.camera.x = state.ship.x;
    state.camera.y = state.ship.y;
    state.targetId = 'nerith';
    state.ship.fuel = 74;
    state.cargo = { he3: 22, ti: 31, h2o: 12 };
    state.mined = { he3: 22, ti: 31, h2o: 12 };
    state.score = 325;
    state.time = 247;
    veyl.scanned = true;
    veyl.deposits = 2;
    addLog(state, 'SCANNED Veyl — Ember Desert. Buried relay of the First Cartographers hums beneath the dunes.', 'good');
    addLog(state, 'MINED +11 Titanium on Veyl (2 deposits left).', 'good');
    addLog(state, 'Asteroid strike! Hull -9.', 'danger');
    addLog(state, 'Docked at Haven Ring. Refuelling and repairs available.', 'info');
    addLog(state, 'Target: Nerith — Ocean World · Water Ice', 'info');
  } else if (scene === 'discovery') {
    // Late play: 5 of 6 scanned, Caelum scan in progress, quotas nearly met.
    for (const id of ['veyl', 'nerith', 'drakka', 'mirell', 'ostryn']) {
      const p = planetById(state, id);
      p.scanned = true;
      p.deposits = 1;
    }
    const caelum = planetById(state, 'caelum');
    state.ship.x = caelum.x - 250;
    state.ship.y = caelum.y - 140;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = Math.atan2(140, 250);
    state.camera.x = state.ship.x;
    state.camera.y = state.ship.y;
    state.targetId = 'caelum';
    state.scan = { planetId: 'caelum', progress: 0.62 };
    input.scanHeld = true; // hold the scan so the ring and discovery land live
    setTimeout(() => { input.scanHeld = false; }, 800); // release: the scan lands, the hint fades
    state.ship.fuel = 41;
    state.ship.hull = 68;
    state.cargo = { he3: 52, ti: 60, h2o: 40 };
    state.mined = { he3: 52, ti: 60, h2o: 40 };
    state.score = 940;
    state.time = 512;
    addLog(state, 'SCANNED Veyl — Ember Desert. Buried relay of the First Cartographers hums beneath the dunes.', 'good');
    addLog(state, 'SCANNED Nerith — Ocean World. Bioluminescent tide-pools pulse in a slow, shared rhythm.', 'good');
    addLog(state, 'SCANNED Drakka — Volcanic World. Obsidian glass fields record a lava flow older than the star.', 'good');
    addLog(state, 'SCANNED Mirell — Ice World. A subglacial ocean vent breathes warm water through the ice.', 'good');
    addLog(state, 'SCANNED Ostryn — Ringed Giant. Ring shepherd moonlets herd glittering ice into perfect arcs.', 'good');
    addLog(state, 'MINED +12 Helium-3 on Ostryn (1 deposits left).', 'good');
    addLog(state, 'Scanning Caelum… storm-eye clouds vent harvestable Helium-3.', 'info');
  }
  updateHud();
}

// ------------------------------------------------------------ main loop

function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  const time = ts / 1000;
  if (state.status === 'playing') {
    state.time += dt;
    stepPlanets(state, dt);
    stepWorld(world, dt);
    stepShip(state, input, dt);
    stepHazards(state, world, dt, sfx);
    handleClick();
    stepScan(dt);
    stepMine(dt);
    stepDock(dt);
    // Auto-target the nearest planet when none is set.
    if (!state.targetId) {
      const near = nearestPlanet(state);
      if (near) state.targetId = near.id;
    }
    checkWin();
    updateHud();
  } else if (state.status === 'title') {
    stepPlanets(state, dt);
    stepWorld(world, dt);
    state.camera.x = 2400 + Math.cos(time * 0.05) * 300;
    state.camera.y = 1800 + Math.sin(time * 0.04) * 200;
  }
  state.flashes = state.flashes.filter((f) => state.time < f.until);
  render(ctx, state, world, time);
  requestAnimationFrame(frame);
}

// Boot.
stepPlanets(state, 0);
showOverlay();
const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
if (scene === 'survey' || scene === 'discovery') {
  applyScene(scene);
} else {
  updateHud();
}
requestAnimationFrame(frame);

// Test / screenshot hook: lets automation drive and inspect the live game.
window.__game = {
  state, world, input, startMission, applyScene,
  get status() { return state.status; },
};
