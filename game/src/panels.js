// Lanternmere's panels: title, catch card, logbook-and-shop, day's-end
// summary and help. These are the frames that prove the loop closes — a
// catch counted, a log that remembers it, a shop that turns coins into
// better gear, and a day weighed at its end.

import { panel, label, drawFish, starRow, coinIcon, rr, INK, INK_DIM, GOLD } from './paint.js';
import { weather, spot, shopRows, stats } from './world.js';
import { RARITY_NAMES, DEPTH_ZONES } from './species.js';

export function drawTitle(ctx, state) {
  // A soft dark veil at the top so the name carries over the dawn.
  const veil = ctx.createLinearGradient(0, 0, 0, 430);
  veil.addColorStop(0, 'rgba(6,20,32,0.62)');
  veil.addColorStop(0.72, 'rgba(6,20,32,0.28)');
  veil.addColorStop(1, 'rgba(6,20,32,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, 1280, 430);

  label(ctx, 'L A N T E R N M E R E', 640, 104, {
    size: 84, align: 'center', weight: 700, font: 'serif', colour: '#fff3d6',
  });
  label(ctx, 'Fish the dawn lake. Read the water, mind the line, fill the logbook.', 640, 162, {
    size: 25, align: 'center', weight: 500, colour: 'rgba(255,240,214,0.92)',
  });

  // Feature chips: the depth of the game, readable at a glance.
  const chips = ['12 species · 3 depth zones', '3 fishing spots', 'Tension fights & surges', 'Logbook + tackle shop'];
  ctx.save();
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
  const widths = chips.map((c) => ctx.measureText(c).width + 36);
  const total = widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 14;
  let x = 640 - total / 2;
  chips.forEach((chip, i) => {
    rr(ctx, x, 196, widths[i], 40, 20);
    ctx.fillStyle = 'rgba(8,24,38,0.66)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,122,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    label(ctx, chip, x + widths[i] / 2, 217, { size: 19, align: 'center', weight: 700 });
    x += widths[i] + 14;
  });
  ctx.restore();

  const pulse = 0.75 + 0.25 * Math.sin(state.time * 3.2);
  label(ctx, 'Press Enter or click to cast your first line', 640, 282, {
    size: 27, align: 'center', weight: 800, colour: `rgba(255,217,122,${pulse})`,
  });
  label(ctx, 'Hold to charge · release to cast · W/S depth · Space to hook · hold to reel, ease off on the surge', 640, 318, {
    size: 18, align: 'center', weight: 500, colour: INK_DIM,
  });
}

export function drawCatchCard(ctx, state) {
  const caught = state.caught;
  if (!caught) return;
  // The trophy hangs in the air on the line, left of its card.
  const fishX = 470;
  const fishY = 300 + Math.sin(state.time * 2.2) * 7;
  drawFish(ctx, caught.species, fishX, fishY, 2.1 + Math.min(0.8, caught.kg * 0.13), 1, state.time * 5, {
    tilt: -0.32,
  });
  label(ctx, caught.isBest ? 'New personal best!' : 'Caught!', fishX, 168, {
    size: 34, align: 'center', weight: 800, font: 'serif', colour: GOLD,
  });

  const x = 742;
  const y = 148;
  const w = 448;
  const h = 392;
  panel(ctx, x, y, w, h, 22);
  label(ctx, caught.name, x + 34, y + 52, { size: 40, weight: 800, font: 'serif' });
  starRow(ctx, x + 46, y + 96, caught.rarity, 5, 12);
  label(ctx, RARITY_NAMES[caught.rarity], x + 176, y + 97, { size: 21, weight: 700, colour: GOLD });

  const rows = [
    ['Weight', `${caught.kg.toFixed(2)} kg`],
    ['Length', `${caught.cm} cm`],
    ['Caught at', caught.spot],
    ['Weather', caught.weather],
  ];
  rows.forEach(([name, value], i) => {
    const ry = y + 146 + i * 40;
    label(ctx, name, x + 34, ry, { size: 20, colour: INK_DIM, weight: 600 });
    label(ctx, value, x + w - 34, ry, { size: 21, align: 'right', weight: 700 });
  });

  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,122,0.3)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 292);
  ctx.lineTo(x + w - 34, y + 292);
  ctx.stroke();
  ctx.restore();

  coinIcon(ctx, x + 52, y + 330, 15);
  label(ctx, `+${caught.value} coins`, x + 80, y + 331, { size: 32, weight: 800, colour: GOLD });
  if (caught.streak > 0) {
    label(ctx, `streak ×${caught.streak + 1} bonus included`, x + 80, y + 362, {
      size: 16, colour: '#ffb37a', weight: 700,
    });
  }

  // The running tally: this catch, counted.
  const tally = `Catch #${state.dayLog.length} today · Day's worth so far: ${state.dayCoins} coins · Purse: ${state.coins}`;
  panel(ctx, 300, 612, 680, 52, 26);
  label(ctx, tally, 640, 639, { size: 21, align: 'center', weight: 700 });
  label(ctx, 'Space / click to cast again · B for logbook & shop', 640, 688, {
    size: 17, align: 'center', colour: INK_DIM, weight: 600,
  });
}

function logbookColumn(ctx, state, x, y, w) {
  label(ctx, 'LOGBOOK', x, y, { size: 21, weight: 800, colour: GOLD, spacing: 3 });
  label(ctx, `Day ${state.day} · ${weather(state).name} · ${spot(state).name}`, x, y + 30, {
    size: 17, colour: INK_DIM, weight: 600,
  });

  const recent = [...state.dayLog].slice(-7).reverse();
  if (!recent.length) {
    label(ctx, 'No catches yet today.', x, y + 78, { size: 19, colour: INK_DIM });
    label(ctx, 'The lake is waiting — cast a line.', x, y + 106, { size: 17, colour: INK_DIM });
  }
  recent.forEach((entry, i) => {
    const ry = y + 72 + i * 42;
    if (i % 2 === 0) {
      rr(ctx, x - 10, ry - 19, w + 20, 38, 9);
      ctx.fillStyle = 'rgba(255,240,214,0.06)';
      ctx.fill();
    }
    label(ctx, entry.name, x, ry, { size: 19, weight: 700 });
    label(ctx, `${entry.kg.toFixed(2)} kg`, x + w - 108, ry, { size: 18, align: 'right', colour: INK_DIM });
    coinIcon(ctx, x + w - 88, ry, 8);
    label(ctx, `${entry.value}`, x + w, ry, { size: 19, align: 'right', weight: 800, colour: GOLD });
  });

  const totalKg = state.dayLog.reduce((sum, e) => sum + e.kg, 0);
  const best = state.log.reduce((top, e) => (!top || e.kg > top.kg ? e : top), null);
  const summaryY = y + 72 + 7 * 42 + 14;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,122,0.3)';
  ctx.beginPath();
  ctx.moveTo(x, summaryY - 16);
  ctx.lineTo(x + w, summaryY - 16);
  ctx.stroke();
  ctx.restore();
  label(ctx, `Today: ${state.dayLog.length} fish · ${totalKg.toFixed(1)} kg · ${state.dayCoins} coins`, x, summaryY + 8, {
    size: 19, weight: 800,
  });
  label(ctx, best ? `Lifetime best: ${best.name}, ${best.kg.toFixed(2)} kg (day ${best.day})` : 'Lifetime best: —', x, summaryY + 38, {
    size: 17, colour: INK_DIM, weight: 600,
  });
  label(ctx, `All-time: ${state.log.length} catches · ${state.lifetimeCoins} coins earned · best streak ×${state.bestStreak}`, x, summaryY + 66, {
    size: 17, colour: INK_DIM, weight: 600,
  });
}

function shopColumn(ctx, state, x, y, w) {
  label(ctx, 'TACKLE SHOP', x, y, { size: 21, weight: 800, colour: GOLD, spacing: 3 });
  coinIcon(ctx, x + w - 122, y, 11);
  label(ctx, `${state.coins} coins`, x + w, y + 1, { size: 21, align: 'right', weight: 800, colour: GOLD });

  const rows = shopRows(state);
  rows.forEach((row, i) => {
    const ry = y + 44 + i * 82;
    const selected = state.shopCursor === i;
    rr(ctx, x - 12, ry - 8, w + 24, 74, 13);
    ctx.fillStyle = selected ? 'rgba(255,217,122,0.14)' : 'rgba(255,240,214,0.045)';
    ctx.fill();
    ctx.strokeStyle = selected ? 'rgba(255,217,122,0.75)' : 'rgba(255,240,214,0.12)';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.stroke();

    label(ctx, row.shelf.name, x, ry + 12, { size: 20, weight: 800 });
    label(ctx, `now: ${row.current.name}`, x, ry + 40, { size: 16, colour: INK_DIM, weight: 600 });
    if (row.next) {
      label(ctx, `→ ${row.next.name}`, x + 196, ry + 12, { size: 18, weight: 700, colour: '#bfe6dd' });
      label(ctx, row.next.note, x + 196, ry + 40, { size: 15, colour: INK_DIM, weight: 500 });
      coinIcon(ctx, x + w - 74, ry + 24, 10);
      label(ctx, `${row.cost}`, x + w, ry + 25, {
        size: 22, align: 'right', weight: 800, colour: row.affordable ? GOLD : '#e08a7a',
      });
    } else {
      label(ctx, 'finest on the lake', x + w, ry + 25, { size: 17, align: 'right', weight: 700, colour: '#bfe6dd' });
    }
    // Tier pips.
    if (row.kind === 'gear') {
      for (let t = 0; t < row.shelf.tiers.length; t++) {
        ctx.beginPath();
        ctx.arc(x + 8 + t * 18, ry + 58, 5, 0, Math.PI * 2);
        ctx.fillStyle = t <= row.tier ? GOLD : 'rgba(247,236,210,0.22)';
        ctx.fill();
      }
    }
  });

  const footY = y + 44 + rows.length * 82 + 16;
  label(ctx, '↑↓ choose · Enter buy · B / Esc back to the water', x, footY, {
    size: 16, colour: INK_DIM, weight: 600,
  });
}

export function drawShopLog(ctx, state) {
  ctx.fillStyle = 'rgba(5,16,26,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 92, 66, 1096, 588, 24);
  label(ctx, "The day's worth, and what to spend it on", 640, 108, {
    size: 30, align: 'center', weight: 800, font: 'serif',
  });
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,122,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(640, 138);
  ctx.lineTo(640, 622);
  ctx.stroke();
  ctx.restore();
  logbookColumn(ctx, state, 140, 160, 452);
  shopColumn(ctx, state, 684, 160, 456);
}

export function drawDayEnd(ctx, state) {
  const s = state.lastDaySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(5,14,28,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 118, 600, 470, 24);
  label(ctx, `Day ${s.day} on Lanternmere`, 640, 176, { size: 40, align: 'center', weight: 800, font: 'serif' });
  label(ctx, `${s.weather} · the lanterns come on`, 640, 216, { size: 19, align: 'center', colour: INK_DIM });

  const rows = [
    ['Fish caught', `${s.catches}`],
    ['Total weight', `${s.totalKg.toFixed(1)} kg`],
    ['Best fish', s.bestKg ? `${s.bestName}, ${s.bestKg.toFixed(2)} kg` : '—'],
    ['Day’s worth', `${s.coins} coins`],
    ['Purse', `${state.coins} coins`],
  ];
  rows.forEach(([name, value], i) => {
    const ry = 272 + i * 46;
    label(ctx, name, 420, ry, { size: 21, colour: INK_DIM, weight: 600 });
    label(ctx, value, 860, ry, { size: 22, align: 'right', weight: 800, colour: i === 3 ? GOLD : INK });
  });

  label(ctx, 'B — spend the day in the tackle shop', 640, 516, { size: 20, align: 'center', weight: 700, colour: '#bfe6dd' });
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 3.2);
  label(ctx, 'Enter — sleep, and fish a new dawn', 640, 550, {
    size: 22, align: 'center', weight: 800, colour: `rgba(255,217,122,${pulse})`,
  });
}

export function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(5,16,26,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 84, 700, 552, 24);
  label(ctx, 'How to fish Lanternmere', 640, 134, { size: 34, align: 'center', weight: 800, font: 'serif' });
  const lines = [
    ['Aim', 'Mouse moves the rod; the arc shows where the lure will land'],
    ['Cast', 'Hold Space / mouse to charge power, release to throw'],
    ['Depth', 'W / S (or ↑ ↓) sink or lift the lure between depth zones'],
    ['Jiggle', 'A / D twitches the lure — curious fish come faster'],
    ['Hook', 'Press Space the instant the “!” bite flashes'],
    ['Fight', 'Hold to reel. When it gathers to surge, ease off or snap'],
    ['Spots', '1 Reed Shallows · 2 Lantern Dock · 3 Deep Channel'],
    ['Shop & log', 'B opens the logbook and tackle shop'],
    ['Other', 'H help · P pause · M mute · R reel in empty'],
  ];
  lines.forEach(([key, text], i) => {
    const y = 192 + i * 44;
    label(ctx, key, 356, y, { size: 20, weight: 800, colour: GOLD });
    label(ctx, text, 492, y, { size: 19, weight: 500 });
  });
  label(
    ctx,
    `Gear now: cast ×${stats(state).castPower.toFixed(2)} · tension cap ${stats(state).tensionCap} · zones: ${DEPTH_ZONES.map((z) => z.name).join(' / ')}`,
    640, 606, { size: 16, align: 'center', colour: INK_DIM },
  );
  label(ctx, 'H / Esc to return to the water', 640, 652 - 40, { size: 17, align: 'center', colour: INK_DIM, weight: 700 });
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,16,26,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  label(ctx, 'Paused', 640, 330, { size: 54, align: 'center', weight: 800, font: 'serif' });
  label(ctx, 'P / Esc to keep fishing', 640, 386, { size: 21, align: 'center', colour: INK_DIM, weight: 600 });
}
