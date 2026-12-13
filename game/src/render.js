// Lanternmere's frame: composing scenery, fish, line and interface into one
// readable picture. The HUD keeps to the edges — purse, day and spot along
// the top, the one control that matters along the bottom, tension wide and
// unmissable while a fish is on — so the water itself stays the stage.

import { drawSky, drawWater, drawReeds, drawDockAndAngler, drawLineTo, drawLure, spotSign } from './scenery.js';
import { drawTitle, drawCatchCard, drawShopLog, drawDayEnd, drawHelp, drawPause } from './panels.js';
import { drawFish, label, pill, panel, rr, coinIcon, INK, INK_DIM, GOLD } from './paint.js';
import {
  VIEW, ANGLER, rodTip, weather, spot, stats, lureZone, fightFishPos, clockLabel,
} from './world.js';
import { DEPTH_ZONES } from './species.js';
import { clamp } from './rng.js';

function drawAmbientFish(ctx, state) {
  for (const fish of state.ambient) {
    // Deep fish are shadows; shallow ones catch a little colour.
    const depthFade = clamp((fish.y - VIEW.surfaceY) / 340, 0, 1);
    drawFish(ctx, fish.species, fish.x, fish.y, fish.size, fish.dir, fish.phase, {
      alpha: 0.5 - depthFade * 0.18,
      silhouette: depthFade > 0.32,
    });
  }
}

function drawSuitorAndLure(ctx, state) {
  const inWater = ['wait', 'bite'].includes(state.mode);
  if (state.mode === 'fly') {
    drawLineTo(ctx, state, state.lure.x, state.lure.y, 0.25);
    drawLure(ctx, state);
    return;
  }
  if (!inWater) return;
  const fish = state.suitor;
  if (fish) {
    const biting = state.mode === 'bite';
    drawFish(ctx, fish.species, fish.x, fish.y, fish.size, fish.dir, fish.phase, {
      alpha: 0.96,
      flash: biting ? 0.7 + 0.3 * Math.sin(state.time * 18) : 0,
      tilt: biting ? Math.sin(state.time * 14) * 0.14 : 0,
    });
  }
  drawLineTo(ctx, state, state.lure.x, state.lure.y, state.mode === 'bite' ? 0.85 : 0.35);
  // Bobber where the line meets the surface.
  const bobY = VIEW.surfaceY + Math.sin(state.time * 2.6) * 2.4 + (state.mode === 'bite' ? 7 : 0);
  ctx.save();
  ctx.beginPath();
  ctx.arc(state.lure.x, bobY, 8, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#e8e2d2';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(state.lure.x, bobY, 8, 0, Math.PI);
  ctx.fillStyle = '#d1603d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(state.lure.x, bobY, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawLure(ctx, state);
}

function drawFight(ctx, state) {
  if (state.mode !== 'fight' || !state.fight) return;
  const fight = state.fight;
  const fish = fight.fish;
  const pos = fightFishPos(state);
  const taut = clamp(fight.tension / stats(state).tensionCap, 0, 1);
  drawLineTo(ctx, state, pos.x + fish.size * 40, pos.y, 0.45 + taut * 0.55);
  const telegraphing = fight.phase === 'telegraph';
  drawFish(ctx, fish.species, pos.x, pos.y, fish.size * 1.25, -1, fish.phase, {
    flash: telegraphing ? 0.55 + 0.45 * Math.sin(state.time * 16) : 0,
    tilt: fight.jump > 0 ? -0.5 + fight.jump * 1.0 : Math.sin(state.time * 4) * 0.12,
  });
  if (fight.jump > 0 || fight.phase === 'surge') {
    ctx.save();
    ctx.strokeStyle = 'rgba(240,250,248,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(pos.x, VIEW.surfaceY + 6, 34 + i * 26 + Math.sin(state.time * 8 + i) * 5, 7 + i * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawCaughtLine(ctx, state) {
  if (state.mode !== 'caught' || !state.caught) return;
  const fishX = 470;
  const fishY = 300 + Math.sin(state.time * 2.2) * 7;
  drawLineTo(ctx, state, fishX + 96, fishY - 26, 0.8);
}

function drawAimArc(ctx, state) {
  if (state.mode !== 'aim' && state.mode !== 'charge') return;
  const tip = rodTip(state);
  const power = state.mode === 'charge' ? state.power : 0.45;
  const reach = stats(state).castPower * spot(state).castReach;
  const speed = (430 + power * 560) * reach;
  let x = tip.x;
  let y = tip.y;
  let vx = Math.cos(state.aimAngle) * speed;
  let vy = Math.sin(state.aimAngle) * speed;
  ctx.save();
  for (let i = 0; i < 44; i++) {
    const dt = 0.045;
    vy += 980 * dt;
    x += vx * dt;
    y += vy * dt;
    if (y > VIEW.surfaceY) break;
    if (i % 2 === 0) {
      ctx.globalAlpha = 0.75 - i * 0.013;
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Landing ring on the surface.
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(clamp(x, 360, 1264), VIEW.surfaceY + 5, 30, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const ripple of state.ripples) {
    const age = state.time - ripple.born;
    if (age < 0) continue;
    const t = age / ripple.life;
    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - t);
    ctx.strokeStyle = '#eaf6f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r + t * 74, (ripple.r + t * 74) * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const p of state.particles) {
    const age = state.time - p.born;
    const t = age / p.life;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = p.kind === 'spark' ? '#ffd97a' : '#dff2f2';
    if (p.kind === 'spark') {
      ctx.shadowColor = 'rgba(255,205,90,0.9)';
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1 - t * 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of state.floaters) {
    const age = state.time - f.born;
    const t = age / f.life;
    label(ctx, f.text, f.x, f.y - t * 54, {
      size: f.size, align: 'center', weight: 800, colour: f.colour,
    });
  }
}

function drawHud(ctx, state) {
  if (state.mode === 'title') {
    // Even on the title the purse and day are visible: the loop is money.
    pill(ctx, 22, 18, `${state.coins} coins`);
    pill(ctx, 1078, 18, `Day ${state.day} · ${weather(state).name}`);
    return;
  }
  let x = 22;
  x += pill(ctx, x, 16, `${state.coins} coins`) + 12;
  x += pill(ctx, x, 16, `Day ${state.day} · ${clockLabel(state)} · ${weather(state).name}`) + 12;
  x += pill(ctx, x, 16, spot(state).name) + 12;
  pill(ctx, x, 16, `Today: ${state.dayLog.length} fish · ${state.dayCoins} coins`);
  if (state.streak >= 2) {
    pill(ctx, 1096, 16, `Streak ×${state.streak}`, { accent: '#ffb37a' });
  }

  if (state.showTitle) return;
  // Day-length bar under the pills.
  const frac = clamp(state.dayTimeLeft / stats(state).daySeconds, 0, 1);
  rr(ctx, 22, 62, 300, 9, 5);
  ctx.fillStyle = 'rgba(8,22,34,0.6)';
  ctx.fill();
  rr(ctx, 22, 62, Math.max(9, 300 * frac), 9, 5);
  const dayGrad = ctx.createLinearGradient(22, 0, 322, 0);
  dayGrad.addColorStop(0, '#f49a5c');
  dayGrad.addColorStop(1, '#ffd97a');
  ctx.fillStyle = dayGrad;
  ctx.fill();
  label(ctx, 'daylight', 332, 67, { size: 13, colour: INK_DIM, weight: 700 });
}

function contextualHint(state) {
  switch (state.mode) {
    case 'aim': return 'Mouse aims · HOLD Space / mouse to charge the cast · 1/2/3 spots · B log & shop · H help';
    case 'charge': return 'Release to cast — fuller power, farther water';
    case 'fly': return 'Away it goes…';
    case 'wait': return `W/S depth (${DEPTH_ZONES[lureZone(state)].name}) · A/D jiggle · R reel in · wait for the “!”`;
    case 'bite': return 'BITE! Press Space / click NOW to set the hook!';
    case 'fight': return 'HOLD Space / mouse to reel · release when it surges or the line snaps';
    case 'caught': return 'Space / click to cast again · B logbook & shop';
    case 'shop': return '↑↓ choose · Enter buy · B / Esc back';
    case 'dayend': return 'B tackle shop · Enter sleep to a new dawn';
    default: return '';
  }
}

function drawBottomBar(ctx, state) {
  if (['title', 'shop', 'dayend', 'caught'].includes(state.mode) || state.showTitle) return;
  const hint = contextualHint(state);
  if (hint) {
    panel(ctx, 240, 664, 800, 42, 21);
    label(ctx, hint, 640, 686, { size: 18, align: 'center', weight: 700 });
  }
  if (state.message && state.time < state.message.until && state.mode !== 'bite') {
    panel(ctx, 290, 606, 700, 46, 23);
    label(ctx, state.message.text, 640, 630, { size: 19, align: 'center', weight: 700, colour: '#ffe9b0' });
  }
}

function drawPowerMeter(ctx, state) {
  if (state.mode !== 'charge' && state.mode !== 'aim') return;
  const x = 66;
  const y = 452;
  const h = 196;
  panel(ctx, x - 16, y - 44, 96, h + 74, 16);
  label(ctx, 'CAST', x + 32, y - 24, { size: 16, align: 'center', weight: 800, colour: GOLD });
  rr(ctx, x, y, 26, h, 13);
  ctx.fillStyle = 'rgba(255,240,214,0.14)';
  ctx.fill();
  const power = state.mode === 'charge' ? state.power : 0;
  if (power > 0) {
    const fillH = Math.max(12, h * power);
    const grad = ctx.createLinearGradient(0, y + h, 0, y);
    grad.addColorStop(0, '#5fb08a');
    grad.addColorStop(0.65, '#ffd97a');
    grad.addColorStop(1, '#e07f2e');
    rr(ctx, x, y + h - fillH, 26, fillH, 13);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  // Sweet-spot band near the top.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y + h * 0.08, 32, h * 0.16);
  ctx.restore();
  label(ctx, state.mode === 'charge' ? `${Math.round(power * 100)}%` : 'hold', x + 32, y + h + 18, {
    size: 16, align: 'center', weight: 800,
  });
}

function drawDepthGauge(ctx, state) {
  if (!['wait', 'bite', 'fight'].includes(state.mode) || state.showTitle) return;
  const x = 1196;
  const y = 380;
  const h = 252;
  panel(ctx, x - 34, y - 46, 76, h + 78, 16);
  label(ctx, 'DEPTH', x + 4, y - 26, { size: 15, align: 'center', weight: 800, colour: GOLD });
  const zoneH = h / 3;
  const zoneColours = ['rgba(95,176,138,0.5)', 'rgba(70,150,180,0.5)', 'rgba(50,90,160,0.55)'];
  for (let zone = 0; zone < 3; zone++) {
    rr(ctx, x - 13, y + zone * zoneH + 2, 26, zoneH - 4, 8);
    ctx.fillStyle = zoneColours[zone];
    ctx.fill();
    if (lureZone(state) === zone) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
  const lureFrac = clamp(state.lure.depth, 0, 1);
  const my = y + lureFrac * h;
  ctx.save();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.moveTo(x - 22, my);
  ctx.lineTo(x - 34, my - 8);
  ctx.lineTo(x - 34, my + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  label(ctx, DEPTH_ZONES[lureZone(state)].name.split(' ')[0], x + 4, y + h + 18, {
    size: 14, align: 'center', weight: 800,
  });
}

function drawTensionMeter(ctx, state) {
  if (state.mode !== 'fight' || !state.fight) return;
  const fight = state.fight;
  const cap = stats(state).tensionCap;
  const frac = clamp(fight.tension / cap, 0, 1);
  const x = 340;
  const y = 556;
  const w = 600;
  panel(ctx, x - 24, y - 58, w + 48, 104, 18);
  label(ctx, `LINE TENSION — ${fight.fish.species.name} · ${fight.fish.kg.toFixed(1)} kg`, x, y - 34, {
    size: 19, weight: 800, colour: GOLD,
  });
  label(ctx, fight.phase === 'surge' ? 'SURGING — EASE OFF!' : fight.phase === 'telegraph' ? 'Gathering to surge…' : 'Reel it in', x + w, y - 34, {
    size: 19, align: 'right', weight: 800,
    colour: fight.phase === 'surge' ? '#ff9a7a' : fight.phase === 'telegraph' ? '#ffd97a' : '#9fe0c0',
  });
  rr(ctx, x, y - 14, w, 26, 13);
  ctx.fillStyle = 'rgba(255,240,214,0.14)';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5fb08a');
  grad.addColorStop(0.55, '#ffd97a');
  grad.addColorStop(0.82, '#f49a5c');
  grad.addColorStop(1, '#e05252');
  if (frac > 0.02) {
    rr(ctx, x, y - 14, Math.max(18, w * frac), 26, 13);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  // Snap zone hatching at the right end.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,100,0.9)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const hx = x + w * 0.9 + i * (w * 0.025);
    ctx.beginPath();
    ctx.moveTo(hx, y + 12);
    ctx.lineTo(hx + 10, y - 14);
    ctx.stroke();
  }
  ctx.restore();
  label(ctx, 'SNAP', x + w - 4, y + 26, { size: 13, align: 'right', weight: 800, colour: '#ff9a7a' });
  // Distance-to-dock bar beneath.
  label(ctx, 'distance to dock', x, y + 26, { size: 14, colour: INK_DIM, weight: 700 });
  rr(ctx, x + 150, y + 19, w - 240, 13, 7);
  ctx.fillStyle = 'rgba(255,240,214,0.14)';
  ctx.fill();
  rr(ctx, x + 150, y + 19, Math.max(10, (w - 240) * (1 - fight.dist)), 13, 7);
  ctx.fillStyle = '#7fd4c0';
  ctx.fill();
  // Fish stamina pips.
  label(ctx, `stamina ${Math.round(fight.stamina * 100)}%`, x + w - 84, y + 26, {
    size: 14, align: 'right', colour: INK_DIM, weight: 700,
  });
}

function drawBitePrompt(ctx, state) {
  if (state.mode !== 'bite') return;
  const scale = 1 + Math.sin(state.time * 16) * 0.1;
  ctx.save();
  ctx.translate(state.lure.x, VIEW.surfaceY - 84);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#e05252';
  ctx.shadowColor = 'rgba(224,82,82,0.8)';
  ctx.shadowBlur = 26;
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  label(ctx, '!', state.lure.x, VIEW.surfaceY - 82, { size: 56, align: 'center', weight: 900, colour: '#ffffff' });
  label(ctx, 'BITE — SPACE!', state.lure.x, VIEW.surfaceY - 138, {
    size: 27, align: 'center', weight: 900, colour: '#ffd97a',
  });
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawAmbientFish(ctx, state);
  drawSuitorAndLure(ctx, state);
  drawFight(ctx, state);
  drawDockAndAngler(ctx, state);
  spotSign(ctx, state);
  drawCaughtLine(ctx, state);
  drawAimArc(ctx, state);
  drawReeds(ctx, state);
  drawParticles(ctx, state);

  drawHud(ctx, state);
  drawPowerMeter(ctx, state);
  drawDepthGauge(ctx, state);
  drawTensionMeter(ctx, state);
  drawBitePrompt(ctx, state);
  drawBottomBar(ctx, state);

  if (state.mode === 'title' || state.showTitle) drawTitle(ctx, state);
  if (state.mode === 'caught') drawCatchCard(ctx, state);
  if (state.mode === 'shop') drawShopLog(ctx, state);
  if (state.mode === 'dayend') drawDayEnd(ctx, state);
  if (state.overlay === 'help') drawHelp(ctx, state);
  if (state.overlay === 'pause') drawPause(ctx);

  // A gentle vignette to seat the frame.
  const vignette = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(4,12,20,0)');
  vignette.addColorStop(1, 'rgba(4,12,20,0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  void ANGLER;
  void coinIcon;
  void INK;
}
