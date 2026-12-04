// VIRELIA BELT SURVEY — render.js
// All canvas drawing: starfield, the star Virelia, planets, asteroids, storms,
// Haven Ring station, the SSV Kestrel, scan/mine rings, target line and labels.
// Drawing only — no simulation or input.

import { STAR, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { distanceTo } from './physics.js';

function drawStarfield(ctx, world, camera, time) {
  const grad = ctx.createRadialGradient(
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, 80, VIEW_WIDTH / 2, VIEW_HEIGHT / 2, 900,
  );
  grad.addColorStop(0, '#0a1030');
  grad.addColorStop(0.55, '#060a1e');
  grad.addColorStop(1, '#02040c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const s of world.stars) {
    const sx = (s.x - camera.x * s.depth) % 1400;
    const sy = (s.y - camera.y * s.depth) % 1000;
    const x = sx < 0 ? sx + 1400 : sx;
    const y = sy < 0 ? sy + 1000 : sy;
    if (x > VIEW_WIDTH || y > VIEW_HEIGHT) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, camera, time) {
  const x = STAR.x - camera.x + VIEW_WIDTH / 2;
  const y = STAR.y - camera.y + VIEW_HEIGHT / 2;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 320);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
  glow.addColorStop(0.35, 'rgba(255, 170, 60, 0.35)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 320, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x - 30, y - 30, 10, x, y, STAR.radius);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.5, '#ffd76a');
  body.addColorStop(1, '#ff9a2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, STAR.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VIRELIA', x, y + STAR.radius + 24);
}

function planetScreenPos(p, camera) {
  return {
    x: p.x - camera.x + VIEW_WIDTH / 2,
    y: p.y - camera.y + VIEW_HEIGHT / 2,
  };
}

function drawPlanet(ctx, p, camera, time) {
  const { x, y } = planetScreenPos(p, camera);
  if (x < -160 || x > VIEW_WIDTH + 160 || y < -160 || y > VIEW_HEIGHT + 160) return;
  // Atmosphere halo.
  const halo = ctx.createRadialGradient(x, y, p.radius * 0.8, x, y, p.radius * 1.5);
  halo.addColorStop(0, p.accent + '44');
  halo.addColorStop(1, p.accent + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, p.radius * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const body = ctx.createRadialGradient(
    x - p.radius * 0.4, y - p.radius * 0.4, p.radius * 0.1, x, y, p.radius,
  );
  body.addColorStop(0, p.color);
  body.addColorStop(1, p.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface bands / craters, seeded by planet id so they never move.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = p.dark;
  const seed = p.id.charCodeAt(0) * 7 + p.id.charCodeAt(1);
  for (let i = 0; i < 5; i++) {
    const by = y - p.radius + ((seed * (i + 3) * 37) % Math.floor(p.radius * 2));
    ctx.fillRect(x - p.radius, by, p.radius * 2, 4 + ((i * 7) % 9));
  }
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    const cx = x + (((seed + i * 53) % 100) / 100 - 0.5) * p.radius * 1.4;
    const cy = y + (((seed + i * 91) % 100) / 100 - 0.5) * p.radius * 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 3 + ((i * 5) % 7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Rings for the ringed giant.
  if (p.id === 'ostryn') {
    ctx.strokeStyle = 'rgba(227, 201, 255, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, p.radius * 1.7, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(227, 201, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, p.radius * 1.95, p.radius * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scanned marker.
  if (p.scanned) {
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7dff9a';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✓ CATALOGUED', x, y - p.radius - 16);
  }
  // Name label.
  ctx.fillStyle = '#eef3ff';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), x, y + p.radius + 18);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '11px monospace';
  ctx.fillText(`${p.kind} · ${p.resource === 'he3' ? 'He-3' : p.resource === 'ti' ? 'Ti' : 'H2O'}`, x, y + p.radius + 34);
}

function drawAsteroids(ctx, world, camera) {
  ctx.fillStyle = '#8d7f74';
  ctx.strokeStyle = '#5c5148';
  ctx.lineWidth = 1.5;
  for (const a of world.asteroids) {
    const x = a.x - camera.x + VIEW_WIDTH / 2;
    const y = a.y - camera.y + VIEW_HEIGHT / 2;
    if (x < -60 || x > VIEW_WIDTH + 60 || y < -60 || y > VIEW_HEIGHT + 60) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    const wobble = Math.sin(a.seed) * 0.25;
    ctx.moveTo(a.r, 0);
    for (let i = 1; i <= 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.r * (0.78 + 0.22 * Math.sin(a.seed + i * 2.3 + wobble));
      ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawStorms(ctx, world, camera, time) {
  for (const s of world.storms) {
    const x = s.x - camera.x + VIEW_WIDTH / 2;
    const y = s.y - camera.y + VIEW_HEIGHT / 2;
    if (x < -450 || x > VIEW_WIDTH + 450 || y < -300 || y > VIEW_HEIGHT + 300) continue;
    const pulse = 0.10 + 0.05 * Math.sin(time * 2 + s.phase);
    const grad = ctx.createRadialGradient(x, y, 10, x, y, s.rx);
    grad.addColorStop(0, `rgba(150, 90, 255, ${pulse + 0.12})`);
    grad.addColorStop(1, 'rgba(150, 90, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, s.rx, s.ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 167, 255, 0.55)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, s.rx, s.ry, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c9a7ff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ ION STORM', x, y - s.ry - 8);
  }
}

function drawStation(ctx, state, camera) {
  const x = state.station.x - camera.x + VIEW_WIDTH / 2;
  const y = state.station.y - camera.y + VIEW_HEIGHT / 2;
  if (x < -120 || x > VIEW_WIDTH + 120 || y < -120 || y > VIEW_HEIGHT + 120) return;
  ctx.strokeStyle = '#8fd8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eef3ff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HAVEN RING', x, y + 52);
  ctx.fillStyle = '#8fd8ff';
  ctx.font = '11px monospace';
  ctx.fillText('refuel · repair', x, y + 68);
}

function drawShip(ctx, state, time) {
  const ship = state.ship;
  const x = ship.x - state.camera.x + VIEW_WIDTH / 2;
  const y = ship.y - state.camera.y + VIEW_HEIGHT / 2;
  const blink = state.time < ship.invulnerableUntil
    && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (blink) ctx.globalAlpha = 0.35;
  // Thruster flame.
  if (ship.thrusting) {
    const flame = 16 + Math.random() * 10;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + flame);
    fg.addColorStop(0, '#ffe9a8');
    fg.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flame);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a slim survey dart with twin pods.
  ctx.fillStyle = '#e8eefc';
  ctx.strokeStyle = '#5f7fb8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(9, 10);
  ctx.lineTo(4, 6);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.arc(0, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb454';
  ctx.fillRect(-13, 4, 4, 8);
  ctx.fillRect(9, 4, 4, 8);
  ctx.restore();
  ctx.fillStyle = '#eef3ff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SSV KESTREL', x, y + 34);
}

function drawTargetLine(ctx, state) {
  if (!state.targetId) return;
  const p = state.planets.find((pl) => pl.id === state.targetId);
  if (!p) return;
  const shipX = VIEW_WIDTH / 2;
  const shipY = VIEW_HEIGHT / 2;
  const { x, y } = planetScreenPos(p, state.camera);
  const dist = Math.round(distanceTo(state, p));
  ctx.strokeStyle = p.scanned ? 'rgba(125, 255, 154, 0.7)' : 'rgba(255, 233, 168, 0.7)';
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(shipX, shipY);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`▸ ${p.name} · ${dist} km`, shipX + 24, shipY - 26);
}

function drawActionRings(ctx, state, time) {
  const scanP = state.scan.planetId
    ? state.planets.find((p) => p.id === state.scan.planetId) : null;
  const mineP = state.mine.planetId
    ? state.planets.find((p) => p.id === state.mine.planetId) : null;
  for (const [p, prog, color, label] of [
    [scanP, state.scan.progress, '#7fe7ff', 'SCANNING'],
    [mineP, state.mine.progress, '#ffb454', 'MINING'],
  ]) {
    if (!p || prog <= 0) continue;
    const { x, y } = planetScreenPos(p, state.camera);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 22, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${label} ${Math.round(prog * 100)}%`, x, y - p.radius - 34);
  }
  // Docked indicator.
  if (state.docked) {
    ctx.fillStyle = '#8fd8ff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DOCKED — REFUELLING · REPAIRING', VIEW_WIDTH / 2, 28);
  }
  // Floating feedback texts.
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  for (const f of state.flashes) {
    if (state.time > f.until) continue;
    const x = f.x - state.camera.x + VIEW_WIDTH / 2;
    const y = f.y - state.camera.y + VIEW_HEIGHT / 2 - 30;
    ctx.globalAlpha = Math.min(1, (f.until - state.time) / 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
}

export function render(ctx, state, world, time) {
  const camera = state.camera;
  drawStarfield(ctx, world, camera, time);
  drawStorms(ctx, world, camera, time);
  drawStar(ctx, camera, time);
  drawStation(ctx, state, camera);
  drawAsteroids(ctx, world, camera);
  for (const p of state.planets) drawPlanet(ctx, p, camera, time);
  drawTargetLine(ctx, state);
  drawShip(ctx, state, time);
  drawActionRings(ctx, state, time);
  // Centre message (warnings, win/lose handled by DOM overlay).
  if (state.message && state.time < state.messageUntil) {
    ctx.fillStyle = 'rgba(2, 6, 18, 0.72)';
    const w = ctx.measureText(state.message).width + 36;
    ctx.fillRect(VIEW_WIDTH / 2 - w / 2, VIEW_HEIGHT - 52, w, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW_WIDTH / 2, VIEW_HEIGHT - 32);
  }
}
