// Lanternmere's scenery: sky, mountains, pine shore, animated water, the
// lantern dock and the angler. Palettes turn with the weather — clear dawn,
// lake mist, soft rain, golden dusk — so each day looks like itself, and
// the water is split into the three depth zones the fish live in.

import { VIEW, ANGLER, rodTip, weather, spot } from './world.js';
import { label, INK_DIM } from './paint.js';
import { DEPTH_ZONES } from './species.js';

const PALETTES = {
  dawn: {
    skyTop: '#2c5f7c', skyMid: '#7fb2b5', skyLow: '#f6c98b', sun: '#fff2cf', sunY: 238,
    far: '#4a7d8c', near: '#2c5566', pines: '#1d4250',
    waterTop: '#3d8a96', waterMid: '#1f5f74', waterDeep: '#0d3247', glow: 'rgba(255,214,140,0.5)',
  },
  mist: {
    skyTop: '#5d7d8a', skyMid: '#a8bfbc', skyLow: '#e8e2cc', sun: '#fdf6e0', sunY: 190,
    far: '#7d9a9c', near: '#55757c', pines: '#3c5c60',
    waterTop: '#5d9296', waterMid: '#356a74', waterDeep: '#173f4e', glow: 'rgba(240,238,210,0.45)',
  },
  rain: {
    skyTop: '#33566b', skyMid: '#5f8696', skyLow: '#b9c4b4', sun: '#e8ecd8', sunY: 170,
    far: '#4c7080', near: '#33525f', pines: '#22414d',
    waterTop: '#3a7d8c', waterMid: '#215a6e', waterDeep: '#0f3648', glow: 'rgba(200,220,205,0.35)',
  },
  dusk: {
    skyTop: '#2a3560', skyMid: '#8a5a7c', skyLow: '#f49a5c', sun: '#ffd9a0', sunY: 292,
    far: '#5c4a72', near: '#3c3358', pines: '#272244',
    waterTop: '#4a6a8c', waterMid: '#274a68', waterDeep: '#102a42', glow: 'rgba(255,170,90,0.55)',
  },
};

export function palette(state) {
  return PALETTES[weather(state).sky] || PALETTES.dawn;
}

function mountainLayer(ctx, baseY, amp, colour, seedOffset, time) {
  ctx.beginPath();
  ctx.moveTo(-20, VIEW.surfaceY + 2);
  const peaks = 9;
  for (let i = 0; i <= peaks; i++) {
    const x = -20 + (1320 / peaks) * i;
    const h = amp * (0.45 + 0.55 * Math.abs(Math.sin(seedOffset + i * 1.93)));
    const px = x + Math.sin(seedOffset * 3 + i * 2.7) * 26;
    ctx.lineTo(px, baseY - h);
    ctx.lineTo(x + 1320 / peaks / 2, baseY - h * 0.38);
  }
  ctx.lineTo(1300, VIEW.surfaceY + 2);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  void time;
}

function pineShore(ctx, colour, state) {
  // A dark treeline along the far shore, with a few lanterns of the village.
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(300, VIEW.surfaceY + 2);
  ctx.lineTo(1280, VIEW.surfaceY + 2);
  ctx.lineTo(1280, VIEW.surfaceY - 26);
  for (let x = 1280; x > 300; x -= 34) {
    const h = 34 + 26 * Math.abs(Math.sin(x * 0.37));
    ctx.lineTo(x - 10, VIEW.surfaceY - 20 - h);
    ctx.lineTo(x - 20, VIEW.surfaceY - 22);
  }
  ctx.closePath();
  ctx.fill();
  // Village windows across the water.
  for (let i = 0; i < 9; i++) {
    const x = 560 + i * 82 + Math.sin(i * 7.3) * 14;
    const flicker = 0.65 + 0.35 * Math.sin(state.time * 2.4 + i * 2.1);
    ctx.save();
    ctx.globalAlpha = 0.5 * flicker;
    ctx.shadowColor = 'rgba(255,190,90,0.95)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffcf87';
    ctx.beginPath();
    ctx.arc(x, VIEW.surfaceY - 16 - (i % 3) * 7, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSky(ctx, state) {
  const p = palette(state);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.surfaceY);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(0.55, p.skyMid);
  grad.addColorStop(1, p.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.surfaceY + 2);

  // Sun (or the pale disc behind mist/rain) with a wide halo.
  const sunX = weather(state).sky === 'dusk' ? 1010 : 930;
  const halo = ctx.createRadialGradient(sunX, p.sunY, 8, sunX, p.sunY, 260);
  halo.addColorStop(0, p.glow);
  halo.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 280, p.sunY - 280, 560, 560);
  ctx.beginPath();
  ctx.arc(sunX, p.sunY, weather(state).sky === 'dusk' ? 44 : 34, 0, Math.PI * 2);
  ctx.fillStyle = p.sun;
  ctx.fill();

  // Slow clouds, long dawn streaks.
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + state.time * (4 + i)) % 1500) - 120;
    const cy = 44 + (i % 4) * 42;
    ctx.globalAlpha = weather(state).sky === 'rain' ? 0.34 : 0.2;
    ctx.fillStyle = weather(state).sky === 'dusk' ? '#5c4468' : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120 + (i % 3) * 46, 13 + (i % 2) * 6, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 70, cy + 8, 84, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Birds heading out over the lake.
  ctx.save();
  ctx.strokeStyle = 'rgba(20,40,55,0.65)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = 640 + i * 64 + Math.sin(state.time * 0.4 + i) * 10;
    const by = 92 + (i % 3) * 26 + Math.sin(state.time * 1.6 + i * 1.7) * 4;
    const flap = Math.sin(state.time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  ctx.restore();

  mountainLayer(ctx, VIEW.surfaceY, 168, p.far, 1.7, state.time);
  // Snow-light on the far ridge.
  ctx.save();
  ctx.globalAlpha = 0.16;
  mountainLayer(ctx, VIEW.surfaceY - 6, 168, '#ffffff', 1.7, state.time);
  ctx.restore();
  mountainLayer(ctx, VIEW.surfaceY, 104, p.near, 4.9, state.time);
  pineShore(ctx, p.pines, state);

  if (weather(state).sky === 'mist') {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const y = 236 + i * 30;
      const drift = Math.sin(state.time * 0.16 + i * 1.9) * 60;
      const mist = ctx.createLinearGradient(0, y - 18, 0, y + 18);
      mist.addColorStop(0, 'rgba(238,242,230,0)');
      mist.addColorStop(0.5, 'rgba(238,242,230,0.4)');
      mist.addColorStop(1, 'rgba(238,242,230,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(-80 + drift, y - 18, 1440, 36);
    }
    ctx.restore();
  }
}

export function drawWater(ctx, state) {
  const p = palette(state);
  const grad = ctx.createLinearGradient(0, VIEW.surfaceY, 0, VIEW.height);
  grad.addColorStop(0, p.waterTop);
  grad.addColorStop(0.34, p.waterMid);
  grad.addColorStop(1, p.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.surfaceY, VIEW.width, VIEW.height - VIEW.surfaceY);

  // Sun path glittering on the surface.
  const sunX = weather(state).sky === 'dusk' ? 1010 : 930;
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const y = VIEW.surfaceY + 8 + i * 7.6;
    const spread = 26 + i * 4.4;
    const wobble = Math.sin(state.time * 2.1 + i * 2.63) * spread * 0.4;
    const len = 14 + 30 * Math.abs(Math.sin(i * 5.1 + state.time * 1.4));
    ctx.globalAlpha = 0.34 * (1 - i / 52);
    ctx.fillStyle = '#ffe3ae';
    ctx.beginPath();
    ctx.ellipse(sunX + wobble, y, len, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Light rays slanting into the deep.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 480 + i * 128 + Math.sin(state.time * 0.24 + i * 1.8) * 22;
    const ray = ctx.createLinearGradient(x, VIEW.surfaceY, x - 90, VIEW.height);
    ray.addColorStop(0, 'rgba(255,236,190,0.11)');
    ray.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.surfaceY);
    ctx.lineTo(x + 44, VIEW.surfaceY);
    ctx.lineTo(x - 46, VIEW.height);
    ctx.lineTo(x - 110, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Depth-zone seams with quiet labels on the right: the water is readable.
  const zoneTop = VIEW.surfaceY + 26;
  const zoneBottom = VIEW.lakeBottom - 36;
  for (let zone = 1; zone < 3; zone++) {
    const y = zoneTop + ((zoneBottom - zoneTop) * zone) / 3;
    ctx.save();
    ctx.strokeStyle = 'rgba(220,245,240,0.16)';
    ctx.setLineDash([7, 9]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(330, y);
    ctx.lineTo(1272, y);
    ctx.stroke();
    ctx.restore();
  }
  for (let zone = 0; zone < 3; zone++) {
    const y = zoneTop + ((zoneBottom - zoneTop) * (zone + 0.5)) / 3;
    label(ctx, `${DEPTH_ZONES[zone].name} · ${DEPTH_ZONES[zone].metres}`, 1144, y, {
      size: 14, colour: 'rgba(220,245,240,0.5)', align: 'right', weight: 600,
    });
  }

  // Lakebed: rocks, weed beds and a sunken rowboat silhouette.
  ctx.save();
  ctx.fillStyle = 'rgba(8,30,42,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= 1280; x += 80) {
    ctx.lineTo(x, VIEW.height - 16 - 12 * Math.abs(Math.sin(x * 0.021)));
  }
  ctx.lineTo(1280, VIEW.height);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 350 + i * 37 + Math.sin(i * 9.1) * 12;
    const h = 34 + 30 * Math.abs(Math.sin(i * 3.7));
    const sway = Math.sin(state.time * 1.1 + i * 1.3) * 7;
    ctx.strokeStyle = 'rgba(46,120,96,0.55)';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height - 8);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.height - h * 0.6, x + sway, VIEW.height - h);
    ctx.stroke();
  }
  ctx.restore();

  // Surface line with a breathing wave.
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x <= 1280; x += 16) {
    const y = VIEW.surfaceY + Math.sin(x * 0.02 + state.time * 2.2) * 2.2;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(255,240,205,0.75)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  if (weather(state).sky === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(215,235,240,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 90; i++) {
      const x = (i * 149 + state.time * 330) % 1340 - 30;
      const y = (i * 97 + state.time * 560) % 720;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawReeds(ctx, state) {
  // Foreground reeds framing both edges of the frame.
  const reedBank = (baseX, count, flip) => {
    for (let i = 0; i < count; i++) {
      const x = baseX + flip * i * 17 + Math.sin(i * 4.3) * 5;
      const h = 96 + 54 * Math.abs(Math.sin(i * 2.9 + baseX));
      const sway = Math.sin(state.time * 1.3 + i * 0.9) * 6;
      ctx.strokeStyle = i % 3 === 0 ? '#2c5a44' : '#1e4636';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, VIEW.surfaceY + 46);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW.surfaceY + 46 - h * 0.6, x + sway, VIEW.surfaceY + 46 - h);
      ctx.stroke();
      if (i % 4 === 1) {
        ctx.fillStyle = '#6b4a2c';
        ctx.beginPath();
        ctx.ellipse(x + sway, VIEW.surfaceY + 40 - h, 5, 17, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  reedBank(6, 7, 1);
  reedBank(1274, 8, -1);
  if (spot(state).id === 'reeds') reedBank(1050, 6, 1);
}

function lantern(ctx, x, y, state, scale = 1) {
  const flicker = 0.85 + 0.15 * Math.sin(state.time * 9 + x);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 74);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * flicker})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-78, -78, 156, 156);
  ctx.strokeStyle = '#2a1e14';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -16);
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.moveTo(-13, -16);
  ctx.lineTo(13, -16);
  ctx.lineTo(9, -7);
  ctx.lineTo(-9, -7);
  ctx.closePath();
  ctx.fill();
  const glass = ctx.createLinearGradient(0, -8, 0, 18);
  glass.addColorStop(0, '#ffe9b0');
  glass.addColorStop(1, '#f59a3c');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-9, -7);
  ctx.lineTo(9, -7);
  ctx.lineTo(11, 17);
  ctx.lineTo(-11, 17);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2a1e14';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-12, 17, 24, 5);
  ctx.restore();
}

export function drawDockAndAngler(ctx, state) {
  const dockY = ANGLER.dockY;
  // Piles and planks of the lantern dock.
  ctx.save();
  ctx.fillStyle = '#4a3421';
  for (const px of [36, 128, 220, 300]) {
    ctx.fillRect(px, dockY + 6, 15, 118);
  }
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 38;
    ctx.fillStyle = i % 2 ? '#6b4a2e' : '#755434';
    ctx.fillRect(x, dockY, 35, 13);
    ctx.fillStyle = 'rgba(30,18,10,0.5)';
    ctx.fillRect(x, dockY + 11, 35, 2);
  }
  ctx.fillStyle = '#54391f';
  ctx.fillRect(0, dockY + 13, 344, 9);
  // A crate, a bucket and the day's keep-net beside the angler.
  ctx.fillStyle = '#7a5a36';
  ctx.fillRect(52, dockY - 34, 42, 34);
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(52, dockY - 34, 42, 34);
  ctx.beginPath();
  ctx.moveTo(52, dockY - 34);
  ctx.lineTo(94, dockY);
  ctx.moveTo(94, dockY - 34);
  ctx.lineTo(52, dockY);
  ctx.stroke();
  ctx.fillStyle = '#8c4a34';
  ctx.beginPath();
  ctx.moveTo(112, dockY - 26);
  ctx.lineTo(140, dockY - 26);
  ctx.lineTo(136, dockY);
  ctx.lineTo(116, dockY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Lantern posts: two on the dock, their reflections trembling below.
  for (const lx of [38, 322]) {
    ctx.fillStyle = '#3c2a18';
    ctx.fillRect(lx - 4, dockY - 132, 8, 132);
    ctx.fillRect(lx - 4, dockY - 138, 30, 7);
    lantern(ctx, lx + 22, dockY - 104, state, 1);
    ctx.save();
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 8; i++) {
      const w = 8 + i * 3.4 + Math.sin(state.time * 3 + i * 2 + lx) * 4;
      ctx.fillStyle = '#ffbe60';
      ctx.beginPath();
      ctx.ellipse(lx + 22 + Math.sin(state.time * 2 + i) * 3, dockY + 22 + i * 15, w, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawAngler(ctx, state);
}

function drawAngler(ctx, state) {
  const x = ANGLER.x;
  const feetY = ANGLER.dockY;
  const lean = state.mode === 'fight' ? 0.1 + Math.min(0.16, state.fight.tension / 700) : 0.04;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(-lean);

  // Boots and legs.
  ctx.fillStyle = '#2e3440';
  ctx.fillRect(-17, -58 + bob * 0.2, 14, 58);
  ctx.fillRect(5, -58 + bob * 0.2, 14, 58);
  ctx.fillStyle = '#1d2129';
  ctx.fillRect(-20, -9, 22, 9);
  ctx.fillRect(3, -9, 23, 9);

  // Oilskin coat with a belt and a warm scarf.
  const coat = ctx.createLinearGradient(0, -138, 0, -48);
  coat.addColorStop(0, '#c96f3b');
  coat.addColorStop(1, '#9a4f27');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-24, -50);
  ctx.quadraticCurveTo(-28, -104, -16, -132);
  ctx.quadraticCurveTo(0, -142, 18, -132);
  ctx.quadraticCurveTo(28, -100, 25, -50);
  ctx.quadraticCurveTo(0, -42, -24, -50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5c3a20';
  ctx.fillRect(-25, -82, 51, 8);
  ctx.fillStyle = '#e8c96a';
  ctx.fillRect(2, -81, 10, 6);
  ctx.fillStyle = '#b84a5e';
  ctx.beginPath();
  ctx.ellipse(2, -134, 17, 8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(10, -132, 9, 30);

  // Head under a sou'wester hat, beard catching the light.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(4, -152 + bob * 0.4, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath();
  ctx.ellipse(10, -140 + bob * 0.4, 11, 13, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0a83c';
  ctx.beginPath();
  ctx.ellipse(3, -164 + bob * 0.4, 27, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -170 + bob * 0.4, 16, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26313c';
  ctx.beginPath();
  ctx.arc(14, -154 + bob * 0.4, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Arms reaching to the rod grip, then the rod itself, bending with load.
  const tip = rodTip(state);
  const gripX = ANGLER.rodBaseX - 26;
  const gripY = ANGLER.rodBaseY + 26;
  ctx.save();
  ctx.strokeStyle = '#b25f31';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 14, feetY - 118);
  ctx.quadraticCurveTo(x + 34, feetY - 96, gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#9a4f27';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 10, feetY - 106);
  ctx.quadraticCurveTo(x + 30, feetY - 82, gripX + 16, gripY - 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 7, 0, Math.PI * 2);
  ctx.arc(gripX + 16, gripY - 12, 6.4, 0, Math.PI * 2);
  ctx.fill();

  // Rod: a tapered curve from butt through grip to the loaded tip.
  const buttX = gripX - 34;
  const buttY = gripY + 30;
  const midX = (gripX + tip.x) / 2;
  const midY = (gripY + tip.y) / 2 - 16;
  ctx.strokeStyle = '#5c3a20';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.lineTo(gripX + 14, gripY - 10);
  ctx.stroke();
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(gripX + 10, gripY - 8);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath();
  ctx.arc(gripX + 2, gripY + 12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6e5416';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawLineTo(ctx, state, targetX, targetY, taut = 0.4) {
  // The fishing line: a catenary-ish curve whose sag vanishes as tension
  // rises, so the fight reads in the line itself.
  const tip = rodTip(state);
  const sag = (1 - taut) * 46;
  const midX = (tip.x + targetX) / 2;
  const midY = Math.max(tip.y, targetY) + sag - Math.abs(targetX - tip.x) * 0.04;
  ctx.save();
  ctx.strokeStyle = 'rgba(250,244,220,0.92)';
  ctx.lineWidth = 1.8;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, targetX, targetY);
  ctx.stroke();
  ctx.restore();
}

export function drawLure(ctx, state) {
  const { x, y } = state.lure;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(state.time * 3.2) * 0.24 + state.lure.jiggle * 0.4);
  // Ember spinner lure: teardrop body, spinning blade, treble hook.
  const body = ctx.createLinearGradient(0, -8, 0, 8);
  body.addColorStop(0, '#ffd97a');
  body.addColorStop(0.55, '#e07f2e');
  body.addColorStop(1, '#b84a2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0c4';
  ctx.beginPath();
  ctx.arc(5, -2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(-15, -4);
  ctx.rotate(state.time * 9);
  ctx.fillStyle = 'rgba(255,225,150,0.9)';
  ctx.beginPath();
  ctx.ellipse(0, -7, 4.4, 8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#d8dde2';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.quadraticCurveTo(2, 15, -4, 16);
  ctx.moveTo(2, 6);
  ctx.quadraticCurveTo(8, 14, 11, 10);
  ctx.stroke();
  ctx.restore();

  // A soft glow ring so the eye finds the lure at depth.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,225,150,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, 21 + Math.sin(state.time * 3.4) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function spotSign(ctx, state) {
  // A painted wooden sign naming the spot, nailed to the dock post.
  ctx.save();
  ctx.translate(80, 172);
  ctx.rotate(-0.03);
  ctx.fillStyle = '#54391f';
  ctx.fillRect(-4, -6, 8, 74);
  ctx.fillStyle = '#6b4a2e';
  ctx.beginPath();
  ctx.moveTo(-78, -34);
  ctx.lineTo(66, -34);
  ctx.lineTo(84, -14);
  ctx.lineTo(66, 6);
  ctx.lineTo(-78, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3c2a18';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  label(ctx, spot(state).name, -2, -14, { size: 19, align: 'center', weight: 800, font: 'serif' });
  ctx.restore();
  void INK_DIM;
}
