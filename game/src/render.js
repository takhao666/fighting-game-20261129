// Ember Clash — everything the player sees.
// One job: paint one frame of the game on the canvas. The stage, the two
// fighters (drawn from code, no image files), the health bars, the timer,
// the meter, the banners and the menus. Nothing here decides the fight;
// main.js owns the match, this file only shows it.

import { ARENA, MATCH } from './config.js';
import { FighterState } from './fighter.js';

const W = ARENA.width;
const H = ARENA.height;

// ---------------------------------------------------------------- stage

function drawStage(ctx, time) {
  // Dusk sky over the Ember Shrine.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.55, '#4b2358');
  sky.addColorStop(0.85, '#a34a2e');
  sky.addColorStop(1, '#e07b39');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, ARENA.groundY + 4);

  // Low sun and drifting embers in the sky.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(640, 470, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 470, 96, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + time * 0.12) % (W + 40) - 20;
    const y = 60 + ((i * 97) % 380) - Math.sin(time * 0.01 + i) * 8;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 179, 71, 0.8)' : 'rgba(255, 122, 47, 0.55)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Far mountains, then the shrine silhouette.
  ctx.fillStyle = '#2c1745';
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.lineTo(180, 330); ctx.lineTo(360, 500);
  ctx.lineTo(560, 360); ctx.lineTo(760, 500);
  ctx.lineTo(960, 320); ctx.lineTo(1160, 500);
  ctx.lineTo(1280, 420); ctx.lineTo(1280, 500);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1e0f30';
  ctx.fillRect(0, 470, W, 34);
  // Stone lanterns flanking the arena.
  drawLantern(ctx, 96, 470);
  drawLantern(ctx, 1184, 470);

  // The stone floor.
  const floor = ctx.createLinearGradient(0, ARENA.groundY, 0, H);
  floor.addColorStop(0, '#3a3348');
  floor.addColorStop(0.12, '#2c2638');
  floor.addColorStop(1, '#17121f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.groundY, W, H - ARENA.groundY);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = i * 160 + 40;
    ctx.beginPath();
    ctx.moveTo(x, ARENA.groundY);
    ctx.lineTo(x - 24, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, ARENA.groundY + 34);
  ctx.lineTo(W, ARENA.groundY + 34);
  ctx.stroke();
  // The glowing seam down the middle of the floor.
  ctx.fillStyle = 'rgba(255, 122, 47, 0.35)';
  ctx.fillRect(636, ARENA.groundY, 8, 4);
}

function drawLantern(ctx, x, baseY) {
  ctx.fillStyle = '#241a33';
  ctx.fillRect(x - 14, baseY - 86, 28, 86);
  ctx.fillStyle = '#ff9a3d';
  ctx.fillRect(x - 20, baseY - 118, 40, 30);
  ctx.fillStyle = 'rgba(255, 200, 120, 0.5)';
  ctx.fillRect(x - 16, baseY - 114, 32, 22);
  ctx.fillStyle = '#241a33';
  ctx.fillRect(x - 26, baseY - 126, 52, 10);
  ctx.fillRect(x - 26, baseY - 88, 52, 6);
}

// ---------------------------------------------------------------- fighters

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Draw one fighter. The pose comes from its state: idle bob, walk cycle,
// jump tuck, block guard, attack extension, hit lean, KO lying down.
export function drawFighter(ctx, f, time) {
  const dir = f.facingRight ? 1 : -1;
  const flash = f.flashFrames > 0;
  const body = flash ? '#ffffff' : f.def.body;
  const dark = flash ? '#e8e8e8' : f.def.dark;
  const accent = f.def.accent;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === FighterState.KO) {
    // Lying flat on the floor, eyes shut.
    ctx.scale(dir, 1);
    ctx.rotate(0);
    drawLying(ctx, f, body, dark, accent);
    ctx.restore();
    return;
  }
  ctx.scale(dir, 1);

  const h = f.height;
  const bob = f.state === FighterState.IDLE ? Math.sin(time * 0.09 + f.x) * 2.5 : 0;
  const walkSwing = f.state === FighterState.WALK ? Math.sin(f.walkCycle * 2.4) : 0;
  const hipY = -h * 0.52 + bob;
  const shoulderY = -h * 0.82 + bob;
  const headY = -h * 0.92 + bob;

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, f.width * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail (Ember) or crystal shards (Rime) behind the body.
  if (f.def.id === 'ember') {
    const wag = Math.sin(time * 0.12 + f.x) * 6;
    ctx.strokeStyle = body;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-f.width * 0.3, hipY + 6);
    ctx.quadraticCurveTo(-f.width * 0.9, hipY - 6 + wag, -f.width * 0.75, hipY - 34 + wag);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-f.width * 0.78, hipY - 24 + wag);
    ctx.lineTo(-f.width * 0.72, hipY - 34 + wag);
    ctx.stroke();
  } else {
    ctx.fillStyle = f.def.glow;
    ctx.beginPath();
    ctx.moveTo(-f.width * 0.42, shoulderY + 8);
    ctx.lineTo(-f.width * 0.72, shoulderY - 22);
    ctx.lineTo(-f.width * 0.34, shoulderY - 4);
    ctx.closePath();
    ctx.fill();
  }

  // Legs.
  const legSpread = f.state === FighterState.WALK ? walkSwing * 12 : 6;
  const frontFootX = 14 + legSpread;
  const backFootX = -16 - legSpread;
  if (f.state === FighterState.JUMP) {
    limb(ctx, 0, hipY, 16, hipY + 34, 12, dark);
    limb(ctx, 0, hipY, -12, hipY + 30, 12, dark);
  } else if (f.state === FighterState.ATTACK && (f.currentMove === 'kick' || f.currentMove === 'sweep')) {
    const ext = f.currentMove === 'sweep' ? 62 : 52;
    const lift = f.currentMove === 'sweep' ? 22 : 38;
    limb(ctx, 0, hipY, ext, hipY - lift + 34, 13, dark);
    limb(ctx, 0, hipY, -14, hipY + 44, 12, dark);
  } else {
    limb(ctx, 0, hipY, frontFootX, 0, 13, dark);
    limb(ctx, 0, hipY, backFootX, 0, 13, dark);
  }

  // Torso.
  const lean = f.state === FighterState.HITSTUN || f.state === FighterState.BLOCKSTUN ? -0.22
    : f.state === FighterState.ATTACK ? 0.16 : 0.05;
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(lean);
  ctx.fillStyle = body;
  roundRect(ctx, -f.width * 0.32, -h * 0.34, f.width * 0.64, h * 0.36, 12);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-f.width * 0.32, -h * 0.06, f.width * 0.64, 6);
  // Belt / chest mark.
  ctx.fillStyle = accent;
  ctx.fillRect(-4, -h * 0.28, 8, h * 0.2);
  ctx.restore();

  // Head (radius scales with the fighter, so the bigger golem reads bigger).
  const headX = 4;
  const headR = Math.max(16, h * 0.11);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'ember') {
    // Fox ears.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(headX - 12, headY - 10); ctx.lineTo(headX - 18, headY - 30); ctx.lineTo(headX - 2, headY - 16);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX + 6, headY - 14); ctx.lineTo(headX + 12, headY - 32); ctx.lineTo(headX + 16, headY - 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(headX - 11, headY - 14); ctx.lineTo(headX - 15, headY - 25); ctx.lineTo(headX - 6, headY - 16);
    ctx.closePath(); ctx.fill();
  } else {
    // Frost crown.
    ctx.fillStyle = f.def.glow;
    ctx.beginPath();
    ctx.moveTo(headX - 14, headY - 8); ctx.lineTo(headX - 8, headY - 30); ctx.lineTo(headX - 2, headY - 12);
    ctx.lineTo(headX + 4, headY - 34); ctx.lineTo(headX + 10, headY - 12); ctx.lineTo(headX + 16, headY - 26);
    ctx.lineTo(headX + 15, headY - 6);
    ctx.closePath(); ctx.fill();
  }
  // Eye: fierce, or shut when KO'd / stunned.
  ctx.fillStyle = '#14101c';
  if (f.state === FighterState.HITSTUN || f.state === FighterState.BLOCKSTUN) {
    ctx.fillRect(headX + 4, headY - 4, 8, 2);
  } else {
    ctx.beginPath();
    ctx.arc(headX + 8, headY - 3, Math.max(3, headR * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms.
  const armY = shoulderY;
  if (f.state === FighterState.BLOCK || f.state === FighterState.BLOCKSTUN) {
    limb(ctx, 0, armY, 22, armY + 6, 11, body);
    limb(ctx, 0, armY, 18, armY - 14, 11, body);
    // Block shimmer.
    ctx.strokeStyle = f.blockFlashFrames > 0 ? 'rgba(159, 216, 255, 0.95)' : 'rgba(159, 216, 255, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(30, armY - 4, 30, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else if (f.state === FighterState.ATTACK && f.currentMove === 'jab') {
    const ext = 46;
    limb(ctx, 0, armY, ext, armY + 2, 11, body);
    limb(ctx, 0, armY, -8, armY + 22, 11, dark);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(ext + 4, armY + 2, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === FighterState.ATTACK && f.currentMove === 'special') {
    limb(ctx, 0, armY, 26, armY - 18, 11, body);
    limb(ctx, 0, armY, 20, armY + 16, 11, dark);
    ctx.fillStyle = f.def.glow;
    ctx.beginPath();
    ctx.arc(34, armY - 22, 9 + Math.sin(time * 0.4) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === FighterState.WIN) {
    limb(ctx, 0, armY, 26, armY - 34, 11, body);
    limb(ctx, 0, armY, -6, armY + 20, 11, dark);
  } else {
    // Guard: fists up.
    const guardBob = Math.sin(time * 0.09 + f.x) * 2;
    limb(ctx, 0, armY, 20, armY - 8 + guardBob, 11, body);
    limb(ctx, 0, armY, 14, armY + 18, 11, dark);
  }
  ctx.restore();
}

function drawLying(ctx, f, body, dark, accent) {
  const h = f.height;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, h * 0.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body stretched along the floor.
  ctx.fillStyle = body;
  roundRect(ctx, -h * 0.48, -26, h * 0.96, 30, 12);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-h * 0.2, -26, 10, 30);
  // Head at the far end, eyes shut.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(h * 0.5, -12, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14101c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(h * 0.5 + 2, -16); ctx.lineTo(h * 0.5 + 10, -16);
  ctx.stroke();
  if (f.def.id === 'ember') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(h * 0.5 - 10, -24); ctx.lineTo(h * 0.5 - 16, -40); ctx.lineTo(h * 0.5 - 2, -28);
    ctx.closePath(); ctx.fill();
  }
  // Little swirl stars above a KO'd fighter.
  ctx.fillStyle = accent;
  for (let i = 0; i < 3; i++) {
    const a = Date.now() * 0.002 + i * 2.1;
    ctx.beginPath();
    ctx.arc(h * 0.5 + Math.cos(a) * 26, -34 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------- HUD

function healthBar(ctx, x, y, w, h, fraction, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#2a2138';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * fraction);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Damage flash line at the bar's edge (hidden when the bar is empty).
  if (fw > 4) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    if (flip) ctx.fillRect(x + w - fw - 2, y, 2, h);
    else ctx.fillRect(x + fw, y, 2, h);
  }
}

function drawHud(ctx, game) {
  const { ember, rime } = game.fighters;
  const barW = 470;
  const barY = 30;
  // Names.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('EMBER', 48, 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe3ff';
  ctx.fillText('RIME', W - 48, 24);
  // Health bars (Ember drains right-to-left from the left side's right edge).
  healthBar(ctx, 48, barY, barW, 22, ember.health / MATCH.maxHealth, '#ff7a2f', false);
  healthBar(ctx, W - 48 - barW, barY, barW, 22, rime.health / MATCH.maxHealth, '#37b6f2', true);
  // Timer in the middle.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath(); ctx.arc(W / 2, 52, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W / 2, 52, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timerSeconds))), W / 2, 62);
  // Meter bars under the health bars.
  meterBar(ctx, 48, 58, barW, 8, ember.meter / MATCH.maxMeter, '#ffb347', false);
  meterBar(ctx, W - 48 - barW, 58, barW, 8, rime.meter / MATCH.maxMeter, '#7fe3ff', true);
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.textAlign = 'left';
  ctx.fillText('METER — SPECIAL READY AT 50', 48, 82);
  ctx.textAlign = 'right';
  ctx.fillText('METER — SPECIAL READY AT 50', W - 48, 82);
  // Round pips, under the meter labels so nothing overlaps.
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    ctx.fillStyle = i < ember.roundsWon ? '#ffb347' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(60 + i * 26, 98, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < rime.roundsWon ? '#7fe3ff' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(W - 60 - i * 26, 98, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`ROUND ${game.round}`, W / 2, 100);
}

function meterBar(ctx, x, y, w, h, fraction, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * fraction);
  ctx.fillStyle = fraction >= 0.5 ? color : 'rgba(255,255,255,0.35)';
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
}

// ---------------------------------------------------------------- effects

function drawProjectiles(ctx, combat) {
  for (const p of combat.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-p.radius * 0.25, -p.radius * 0.25, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-Math.sign(p.vx) * p.radius * 2.4, 0);
    ctx.lineTo(-Math.sign(p.vx) * p.radius * 0.9, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, combat) {
  for (const p of combat.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawAnnouncements(ctx, combat) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  for (const a of combat.announcements) {
    ctx.globalAlpha = Math.min(1, a.life / 20);
    ctx.fillStyle = a.color;
    ctx.fillText(a.text, a.x, a.y - (40 - a.life) * 0.6);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  const pop = Math.min(1, banner.age / 8);
  ctx.save();
  ctx.translate(W / 2, 300);
  ctx.scale(0.8 + 0.2 * pop, 0.8 + 0.2 * pop);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(banner.text, 0, 0);
  ctx.fillStyle = banner.color;
  ctx.fillText(banner.text, 0, 0);
  if (banner.sub) {
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(banner.sub, 0, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(banner.sub, 0, 44);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- screens

function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(12, 8, 22, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 108px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('EMBER CLASH', W / 2, 168);
  const grad = ctx.createLinearGradient(W / 2 - 380, 0, W / 2 + 380, 0);
  grad.addColorStop(0, '#ff8a3d');
  grad.addColorStop(0.5, '#ffd166');
  grad.addColorStop(1, '#5ec8f2');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', W / 2, 168);
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player fighting game — fox-fire vs frost', W / 2, 208);

  // The two fighters posing on the title screen.
  const poseEmber = { ...game.fighters.ember, x: 420, y: ARENA.groundY, state: FighterState.IDLE, facingRight: true, flashFrames: 0, blockFlashFrames: 0, walkCycle: 0 };
  const poseRime = { ...game.fighters.rime, x: 860, y: ARENA.groundY, state: FighterState.IDLE, facingRight: false, flashFrames: 0, blockFlashFrames: 0, walkCycle: 0 };
  drawFighter(ctx, poseEmber, time);
  drawFighter(ctx, poseRime, time);

  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('EMBER — Fox-fire Spirit', 420, 668);
  ctx.fillStyle = '#7fe3ff';
  ctx.fillText('RIME — Frost Golem', 860, 668);

  // Mode select and controls.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, W / 2 - 430, 250, 860, 150, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillText(game.vsCpu ? '▶  2  —  vs CPU (Rime)' : '▶  1  —  two players, one keyboard', W / 2, 292);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Press 1 for two players · 2 for vs CPU · Enter to fight', W / 2, 330);
  ctx.fillStyle = '#cfc8e0';
  ctx.font = '18px "Trebuchet MS", sans-serif';
  ctx.fillText('Ember — A/D move · W jump · S block · F jab · G kick · H Foxfire Burst', W / 2, 362);
  ctx.fillText('Rime  — ◀ ▶ move · ▲ jump · ▼ block · , jab · . sweep · / Shard Volley', W / 2, 388);
  if (Math.floor(time / 30) % 2 === 0) {
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('— press ENTER or click to start —', W / 2, 440);
  }
}

function drawMatchEnd(ctx, game) {
  ctx.fillStyle = 'rgba(12, 8, 22, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const winner = game.matchWinner;
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  const text = winner ? `${winner.name} WINS THE MATCH` : 'DRAW';
  ctx.strokeText(text, W / 2, 250);
  ctx.fillStyle = winner ? winner.def.glow : '#ffffff';
  ctx.fillText(text, W / 2, 250);
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Final score — Ember ${game.fighters.ember.roundsWon} : ${game.fighters.rime.roundsWon} Rime`, W / 2, 300);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Press R to rematch · press T for the title screen', W / 2, 340);
}

function drawFooter(ctx) {
  ctx.textAlign = 'center';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText('Ember: A/D move · W jump · S block · F jab · G kick · H special      Rime: arrows · , jab · . sweep · / special', W / 2, H - 12);
}

// ---------------------------------------------------------------- frame

export function renderFrame(ctx, game, time) {
  ctx.save();
  const shake = game.combat.shakeOffset();
  ctx.translate(shake.x, shake.y);
  drawStage(ctx, time);
  drawProjectiles(ctx, game.combat);
  drawFighter(ctx, game.fighters.ember, time);
  drawFighter(ctx, game.fighters.rime, time);
  drawParticles(ctx, game.combat);
  drawAnnouncements(ctx, game.combat);
  ctx.restore();

  if (game.mode === 'title') {
    drawTitle(ctx, game, time);
    return;
  }
  drawHud(ctx, game);
  drawBanner(ctx, game.banner);
  if (game.mode === 'matchEnd') drawMatchEnd(ctx, game);
  else if (game.mode === 'fight' || game.mode === 'intro' || game.mode === 'roundEnd') drawFooter(ctx);
}
