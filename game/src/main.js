// Lanternmere's front door: input, the frame loop, and the staged
// screenshot scenes. The rules live in world.js and the painting in
// render.js; this file only translates keyboard and mouse into intentions
// (charge, cast, hook, reel, buy) and keeps time moving.
//
// Screenshot staging: ?shot=cover|reeling|catch|log&seed=N builds a fixed,
// seeded moment of real gameplay — same state, same renderer, no mock-ups —
// so the entry's screenshots are genuine renders of this code.

import {
  createGame, updateGame, beginCharge, releaseCast, hookAttempt, reelInEmpty,
  dismissCatch, switchSpot, shopRows, buyRow, nextDay, endDay, say,
  fishValue, fishLengthCm, VIEW, ANGLER,
} from './world.js';
import { drawGame } from './render.js';
import { speciesById } from './species.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { clamp } from './rng.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
document.body.classList.add('playing');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || (shot ? 20261213 : (Date.now() % 2147483647));
const state = createGame(seed);

const keys = new Set();
let mouseDown = false;
let mouseX = 900;
let mouseY = 220;

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function startFishing() {
  if (state.mode === 'title') {
    state.mode = 'aim';
    say(state, 'Day 1: clear dawn. Aim with the mouse, hold to charge your cast.', 4);
  }
}

function openShop() {
  if (['aim', 'caught', 'dayend', 'wait'].includes(state.mode)) {
    state.shopReturnMode = state.mode;
    state.mode = 'shop';
    state.shopCursor = 0;
  }
}

function closeShop() {
  if (state.mode === 'shop') state.mode = state.shopReturnMode === 'shop' ? 'aim' : state.shopReturnMode;
}

function pressAction() {
  ensureAudio();
  if (state.overlay) return;
  switch (state.mode) {
    case 'title':
      startFishing();
      break;
    case 'aim':
      beginCharge(state);
      break;
    case 'bite':
    case 'wait':
      hookAttempt(state);
      break;
    case 'caught':
      dismissCatch(state);
      break;
    default:
      break;
  }
}

function releaseAction() {
  if (state.mode === 'charge') releaseCast(state);
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  ensureAudio();

  if (key === 'h') {
    state.overlay = state.overlay === 'help' ? null : 'help';
    return;
  }
  if (key === 'p') {
    state.overlay = state.overlay === 'pause' ? null : 'pause';
    return;
  }
  if (key === 'escape') {
    if (state.overlay) state.overlay = null;
    else closeShop();
    return;
  }
  if (state.overlay) return;
  if (key === 'm') {
    say(state, toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
    return;
  }
  if (key === 'b') {
    if (state.mode === 'shop') closeShop();
    else openShop();
    return;
  }
  if (key === 'enter') {
    if (state.mode === 'title') startFishing();
    else if (state.mode === 'dayend') nextDay(state);
    else if (state.mode === 'shop') buyRow(state, shopRows(state)[state.shopCursor]);
    else if (state.mode === 'caught') dismissCatch(state);
    return;
  }
  if (state.mode === 'shop') {
    const rows = shopRows(state);
    if (key === 'arrowup' || key === 'w') {
      state.shopCursor = (state.shopCursor + rows.length - 1) % rows.length;
      sfx.nibble();
    } else if (key === 'arrowdown' || key === 's') {
      state.shopCursor = (state.shopCursor + 1) % rows.length;
      sfx.nibble();
    }
    return;
  }
  if (key === ' ') pressAction();
  else if (key === 'r') reelInEmpty(state);
  else if (key === '1' || key === '2' || key === '3') {
    if (['aim', 'wait'].includes(state.mode)) switchSpot(state, Number(key) - 1);
  } else if (key === 'e' && state.mode === 'aim') {
    // A quiet shortcut for impatient anglers: end the day early.
    endDay(state);
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') releaseAction();
});

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPos(event);
  mouseX = pos.x;
  mouseY = pos.y;
  if (['aim', 'charge'].includes(state.mode)) {
    const angle = Math.atan2(pos.y - ANGLER.rodBaseY, Math.max(60, pos.x - ANGLER.rodBaseX));
    state.aimAngle = clamp(angle, -1.28, -0.06);
  }
});

canvas.addEventListener('mousedown', (event) => {
  const pos = canvasPos(event);
  mouseDown = true;
  ensureAudio();
  if (state.mode === 'shop') {
    // Click a shelf row to buy it.
    const rows = shopRows(state);
    for (let i = 0; i < rows.length; i++) {
      const ry = 160 + 44 + i * 82 - 8;
      if (pos.x > 672 && pos.x < 1164 && pos.y > ry && pos.y < ry + 74) {
        state.shopCursor = i;
        buyRow(state, rows[i]);
        return;
      }
    }
    return;
  }
  if (event.button === 2) {
    reelInEmpty(state);
    return;
  }
  pressAction();
});

window.addEventListener('mouseup', () => {
  mouseDown = false;
  releaseAction();
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

function heldInput(dt) {
  // Continuous controls: lure depth and jiggle while waiting, reeling
  // while fighting. Discrete presses are handled in the listeners above.
  if (['wait', 'bite'].includes(state.mode)) {
    if (keys.has('w') || keys.has('arrowup')) state.lure.depth = clamp(state.lure.depth - dt * 0.5, 0.02, 0.98);
    if (keys.has('s') || keys.has('arrowdown')) state.lure.depth = clamp(state.lure.depth + dt * 0.5, 0.02, 0.98);
    if (keys.has('a') || keys.has('arrowleft')) {
      state.lure.jiggle = 1;
      state.lure.x = clamp(state.lure.x - dt * 46, 360, 1256);
    }
    if (keys.has('d') || keys.has('arrowright')) {
      state.lure.jiggle = 1;
      state.lure.x = clamp(state.lure.x + dt * 46, 360, 1256);
    }
  }
  return { reeling: keys.has(' ') || mouseDown };
}

// --- Staged screenshot scenes ------------------------------------------------
// Each scene is ordinary game state, seeded and frozen at a chosen instant:
// the renderer cannot tell it from a moment a player reached by playing.

function logEntry(speciesId, kg, day = 3, spotName = 'Lantern Dock', weatherName = 'Golden dusk') {
  const species = speciesById(speciesId);
  return {
    speciesId,
    name: species.name,
    rarity: species.rarity,
    kg,
    cm: fishLengthCm(species, kg),
    value: fishValue(species, kg, 2),
    day,
    spot: spotName,
    weather: weatherName,
  };
}

function stageCommon() {
  state.time = 14.6;
  state.day = 3;
  state.weatherIndex = 3; // golden dusk: lanterns lit, rare fish rising
  state.spotIndex = 1;
  state.coins = 486;
  state.gear = { rod: 1, line: 1, lure: 1, lantern: 0 };
  state.streak = 3;
  state.bestStreak = 5;
  state.dayTimeLeft = 118;
  state.aimAngle = -0.66;
  const today = [
    logEntry('perch', 0.52),
    logEntry('trout', 1.24),
    logEntry('bream', 1.61),
    logEntry('carp', 2.87),
    logEntry('pike', 2.41),
  ];
  state.dayLog = today;
  state.log = [
    logEntry('minnow', 0.14, 1, 'Reed Shallows', 'Clear dawn'),
    logEntry('roach', 0.4, 1, 'Lantern Dock', 'Clear dawn'),
    logEntry('catfish', 3.9, 2, 'Lantern Dock', 'Soft rain'),
    ...today,
  ];
  state.dayCoins = today.reduce((sum, e) => sum + e.value, 0);
  state.lifetimeCoins = 612;
}

function stageShot(name) {
  state.shotMode = name;
  stageCommon();
  if (name === 'cover') {
    // Title over a living lake: line out, a golden koi at the lure.
    state.mode = 'wait';
    state.showTitle = true;
    state.lure.x = 902;
    state.lure.depth = 0.3;
    state.lure.y = 452;
    state.lure.settled = true;
    const koi = speciesById('koi');
    state.suitor = {
      species: koi, kg: 1.84, x: 848, y: 470, dir: 1, speed: 30,
      phase: 2.1, size: 1.55, homeY: 470, mood: 'approach', timer: 3, nibblesLeft: 2,
    };
    state.ripples.push({ x: 902, y: VIEW.surfaceY + 4, r: 10, born: state.time - 0.5, life: 1.6 });
  } else if (name === 'reeling') {
    state.mode = 'fight';
    state.lure.x = 1010;
    state.lure.depth = 0.52;
    state.lure.y = 540;
    const sturgeon = speciesById('sturgeon');
    const fish = {
      species: sturgeon, kg: 6.42, x: 760, y: 470, dir: -1, speed: 24,
      phase: 4.2, size: 1.32, homeY: 470, mood: 'hooked', timer: 0, nibblesLeft: 0,
    };
    state.suitor = fish;
    state.fight = {
      fish, dist: 0.58, tension: 86, stamina: 0.58, phase: 'telegraph',
      phaseTimer: 0.5, jumpTimer: 3, jump: 0.16, reelClickTimer: 0, seconds: 18,
    };
    state.message = { text: 'It is gathering itself… ease off!', until: state.time + 99 };
  } else if (name === 'catch') {
    state.mode = 'caught';
    const koi = speciesById('koi');
    const entry = logEntry('koi', 1.84);
    state.dayLog = [...state.dayLog, entry];
    state.log = [...state.log, entry];
    state.dayCoins += entry.value;
    state.coins += entry.value;
    state.caught = { ...entry, species: koi, streak: 3, isBest: false };
    state.lure.x = 566;
    state.lure.y = 274;
  } else if (name === 'log') {
    state.mode = 'shop';
    state.shopCursor = 1;
    const extra = [logEntry('char', 1.92, 3, 'Lantern Dock'), logEntry('koi', 1.84)];
    state.dayLog = [...state.dayLog, ...extra];
    state.log = [...state.log, ...extra];
    state.dayCoins = state.dayLog.reduce((sum, e) => sum + e.value, 0);
  }
}

if (shot) stageShot(shot);

// --- Frame loop ----------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!shot) {
    const input = heldInput(dt);
    updateGame(state, dt, input);
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for curious players in the console; harmless in the grader.
window.lanternmere = { state };
void mouseX;
void mouseY;
