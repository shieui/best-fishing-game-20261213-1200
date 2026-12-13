// Lanternmere's simulation: the lake, the fish, the fight and the ledger.
//
// This module owns game state and every rule that changes it — casting,
// lure depth, which species a spot and weather offer, the bite, the tension
// fight, what a catch is worth, the shop and the turning of days. It never
// touches the canvas or the keyboard: main.js feeds it input, render.js
// paints whatever state it finds. All randomness comes from the seeded rng
// carried on the state, so staged screenshot frames are reproducible.

import { makeRng, range, intRange, pick, chance, weightedPick, clamp, lerp } from './rng.js';
import { SPECIES, SPOTS, WEATHERS, SHOP, gearStats, speciesById } from './species.js';
import { sfx } from './audio.js';

export const VIEW = { width: 1280, height: 720, surfaceY: 338, lakeBottom: 706 };
export const ANGLER = { x: 196, dockY: 338, rodBaseX: 228, rodBaseY: 252 };

export function rodTip(state) {
  // The rod bends toward the pull: aim angle when casting, lure when fighting.
  const bend = state.mode === 'fight' ? clamp(state.fight.tension / 130, 0, 0.85) : 0;
  const angle = state.aimAngle + bend * 0.55;
  const length = 168;
  return {
    x: ANGLER.rodBaseX + Math.cos(angle) * length,
    y: ANGLER.rodBaseY + Math.sin(angle) * length,
  };
}

export function createGame(seed) {
  const state = {
    rng: makeRng(seed),
    seed,
    mode: 'title',
    overlay: null, // 'help' | 'pause' | null
    shopReturnMode: 'aim',
    time: 0,
    day: 1,
    weatherIndex: 0,
    spotIndex: 1, // Lantern Dock, the home pier
    unlockedSpots: [true, true, false],
    coins: 40,
    gear: { rod: 0, line: 0, lure: 0, lantern: 0 },
    dayTimeLeft: gearStats({ rod: 0, line: 0, lure: 0, lantern: 0 }).daySeconds,
    dayOverPending: false,
    aimAngle: -0.62,
    power: 0,
    powerDir: 1,
    lure: { x: 0, y: 0, vx: 0, vy: 0, depth: 0.42, settled: false, jiggle: 0 },
    castDistance: 0,
    ambient: [],
    suitor: null,
    biteWindow: 0,
    fight: null,
    caught: null,
    streak: 0,
    bestStreak: 0,
    log: [],
    dayLog: [],
    dayCoins: 0,
    lifetimeCoins: 0,
    casts: 0,
    snapped: 0,
    escaped: 0,
    message: null,
    particles: [],
    ripples: [],
    floaters: [],
    shopCursor: 0,
    shopTab: 'shop', // 'shop' | 'log'
    lastDaySummary: null,
    shotMode: null,
  };
  seedAmbient(state);
  return state;
}

export function weather(state) {
  return WEATHERS[state.weatherIndex % WEATHERS.length];
}

export function spot(state) {
  return SPOTS[state.spotIndex];
}

export function stats(state) {
  return gearStats(state.gear);
}

// The lure's depth is a 0..1 dial the player turns with W/S; the three
// zones are where different species live, and the HUD names the zone.
export function lureZone(state) {
  const d = state.lure.depth + spot(state).depthBias * 0.12;
  if (d < 0.34) return 0;
  if (d < 0.68) return 1;
  return 2;
}

export function lureY(state) {
  const top = VIEW.surfaceY + 26;
  const bottom = VIEW.lakeBottom - 36;
  return lerp(top, bottom, clamp(state.lure.depth, 0, 1));
}

export function say(state, text, seconds = 2.6) {
  state.message = { text, until: state.time + seconds };
}

export function addFloater(state, x, y, text, colour = '#ffe9b0', size = 26) {
  state.floaters.push({ x, y, text, colour, size, born: state.time, life: 1.9 });
}

export function splashAt(state, x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = range(state.rng, -Math.PI * 0.85, -Math.PI * 0.15);
    const speed = range(state.rng, 60, 240) * power;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: range(state.rng, 1.6, 4.2),
      born: state.time,
      life: range(state.rng, 0.45, 0.95),
      kind: 'drop',
    });
  }
  state.ripples.push({ x, y: VIEW.surfaceY + 4, r: 6, born: state.time, life: 1.6 });
  state.ripples.push({ x, y: VIEW.surfaceY + 4, r: 2, born: state.time + 0.18, life: 1.6 });
}

export function sparkleAt(state, x, y, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = range(state.rng, 0, Math.PI * 2);
    const speed = range(state.rng, 24, 130);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 40,
      r: range(state.rng, 1.4, 3.4),
      born: state.time,
      life: range(state.rng, 0.6, 1.3),
      kind: 'spark',
    });
  }
}

// --- The fish in the water -------------------------------------------------

function rollWeight(state, species) {
  // Skewed toward the small end; a heavy one is an event.
  const t = Math.pow(state.rng(), 1.6);
  return lerp(species.kg[0], species.kg[1], t);
}

export function fishLengthCm(species, kg) {
  return Math.round(14 + Math.cbrt(kg) * 34 + species.rarity * 2);
}

export function fishValue(species, kg, streak) {
  const streakBonus = 1 + Math.min(streak, 8) * 0.08;
  return Math.max(2, Math.round(kg * species.coinsPerKg * streakBonus));
}

// Which species can bite right now, and how likely each is: spot and depth
// zone gate the pool, weather and lure tier tilt it toward the rare end.
export function bitePool(state) {
  const zone = lureZone(state);
  const here = spot(state).id;
  const sky = weather(state).id;
  const pool = [];
  for (const species of SPECIES) {
    if (!species.spots.includes(here)) continue;
    const zoneGap = Math.abs(species.zone - zone);
    if (zoneGap > 1) continue;
    let weight = Math.pow(0.42, species.rarity - 1);
    if (zoneGap === 1) weight *= 0.22;
    if (species.weather === sky) weight *= 2.1;
    if (species.rarity >= 4) weight *= stats(state).rarePull;
    if (species.rarity === 5 && sky === 'dusk') weight *= 1.8;
    pool.push({ species, weight });
  }
  return pool;
}

function makeFish(state, species, x, y) {
  const kg = rollWeight(state, species);
  return {
    species,
    kg,
    x, y,
    dir: chance(state.rng, 0.5) ? 1 : -1,
    speed: range(state.rng, 16, 42) * (1.15 - species.fight * 0.18),
    phase: range(state.rng, 0, Math.PI * 2),
    size: 0.55 + Math.cbrt(kg) * 0.5,
    homeY: y,
    mood: 'wander', // wander | approach | nibble | bite | hooked | flee
    timer: range(state.rng, 1, 4),
    nibblesLeft: 0,
  };
}

export function seedAmbient(state) {
  state.ambient = [];
  const zoneY = [VIEW.surfaceY + 78, VIEW.surfaceY + 185, VIEW.surfaceY + 300];
  for (let i = 0; i < 11; i++) {
    const species = pick(state.rng, SPECIES.filter((s) => s.rarity <= 3));
    const y = zoneY[species.zone] + range(state.rng, -26, 26);
    const fish = makeFish(state, species, range(state.rng, 420, 1220), y);
    fish.size *= 0.8;
    state.ambient.push(fish);
  }
}

function updateAmbient(state, dt) {
  for (const fish of state.ambient) {
    fish.phase += dt * (2.2 + fish.speed * 0.05);
    fish.x += fish.dir * fish.speed * dt;
    fish.y = fish.homeY + Math.sin(state.time * 0.7 + fish.phase) * 9;
    if (fish.x > 1260) fish.dir = -1;
    if (fish.x < 330) fish.dir = 1;
  }
}

// --- Casting ---------------------------------------------------------------

export function beginCharge(state) {
  if (state.mode !== 'aim') return;
  state.mode = 'charge';
  state.power = 0;
  state.powerDir = 1;
}

export function releaseCast(state) {
  if (state.mode !== 'charge') return;
  const tip = rodTip(state);
  const reach = stats(state).castPower * spot(state).castReach;
  const speed = (430 + state.power * 560) * reach;
  state.lure.x = tip.x;
  state.lure.y = tip.y;
  state.lure.vx = Math.cos(state.aimAngle) * speed;
  state.lure.vy = Math.sin(state.aimAngle) * speed;
  state.lure.settled = false;
  state.mode = 'fly';
  state.casts += 1;
  sfx.castWhoosh();
}

function updateFly(state, dt) {
  const lure = state.lure;
  lure.vy += 980 * dt;
  lure.x += lure.vx * dt;
  lure.y += lure.vy * dt;
  if (lure.y >= VIEW.surfaceY + 2 && lure.vy > 0) {
    lure.y = VIEW.surfaceY + 6;
    lure.settled = true;
    state.castDistance = clamp((lure.x - ANGLER.x) / 980, 0.12, 1);
    state.mode = 'wait';
    splashAt(state, lure.x, VIEW.surfaceY, 26, 1);
    sfx.splash(false);
    scheduleSuitor(state);
    say(state, 'Lure down. W/S sets the depth — watch for the bite.', 3.2);
  }
  if (lure.x > 1270) lure.x = 1270;
}

// --- Waiting for the bite ----------------------------------------------------

function scheduleSuitor(state) {
  const pool = bitePool(state);
  if (!pool.length) {
    state.suitor = null;
    return;
  }
  const chosen = weightedPick(state.rng, pool).species;
  const fromLeft = chance(state.rng, 0.5);
  const fish = makeFish(
    state, chosen,
    clamp(state.lure.x + (fromLeft ? -340 : 340), 360, 1240),
    lureY(state) + range(state.rng, -30, 30),
  );
  fish.mood = 'approach';
  fish.timer = range(state.rng, 2.2, 5.2) / weather(state).biteBonus;
  fish.nibblesLeft = intRange(state.rng, 1, 3);
  state.suitor = fish;
}

function updateWait(state, dt) {
  const lure = state.lure;
  lure.y += (lureY(state) - lure.y) * Math.min(1, dt * 2.4);
  lure.jiggle = Math.max(0, lure.jiggle - dt * 2.2);
  const fish = state.suitor;
  if (!fish) {
    scheduleSuitor(state);
    return;
  }
  fish.phase += dt * 3.4;
  const tx = lure.x + (fish.dir > 0 ? -34 : 34);
  const ty = lure.y + 6;
  if (fish.mood === 'approach') {
    fish.timer -= dt * (1 + lure.jiggle * 0.9);
    const dx = tx - fish.x;
    fish.dir = dx >= 0 ? 1 : -1;
    fish.x += clamp(dx, -1, 1) * (46 + fish.species.fight * 26) * dt;
    fish.y += (ty - fish.y) * Math.min(1, dt * 1.6);
    if (fish.timer <= 0 && Math.abs(dx) < 120) {
      fish.mood = 'nibble';
      fish.timer = range(state.rng, 0.55, 1.0);
    }
  } else if (fish.mood === 'nibble') {
    fish.x += (tx - fish.x) * Math.min(1, dt * 3);
    fish.y += (ty + Math.sin(state.time * 9) * 4 - fish.y) * Math.min(1, dt * 4);
    fish.timer -= dt;
    if (fish.timer <= 0) {
      fish.nibblesLeft -= 1;
      sfx.nibble();
      state.ripples.push({ x: lure.x, y: VIEW.surfaceY + 4, r: 4, born: state.time, life: 1.1 });
      if (fish.nibblesLeft <= 0) {
        fish.mood = 'bite';
        state.mode = 'bite';
        state.biteWindow = 0.9;
        splashAt(state, lure.x, VIEW.surfaceY, 16, 0.8);
        sfx.bite();
      } else {
        fish.timer = range(state.rng, 0.6, 1.25);
        say(state, 'A nibble… wait for the real bite.', 1.4);
      }
    }
  }
}

export function reelInEmpty(state) {
  // R or a right-click brings the lure home without a fish.
  if (state.mode !== 'wait' && state.mode !== 'bite') return;
  state.suitor = null;
  state.mode = 'aim';
  say(state, 'Reeled in. Cast again.', 1.6);
  afterAction(state);
}

// --- The hook and the fight --------------------------------------------------

export function hookAttempt(state) {
  if (state.mode === 'bite' && state.suitor) {
    const fish = state.suitor;
    fish.mood = 'hooked';
    state.fight = {
      fish,
      dist: clamp(state.castDistance, 0.3, 1),
      tension: 34,
      stamina: 1,
      phase: 'calm', // calm | telegraph | surge
      phaseTimer: range(state.rng, 1.1, 2.0),
      jumpTimer: range(state.rng, 1.6, 3.2),
      jump: 0,
      reelClickTimer: 0,
      seconds: 0,
    };
    state.mode = 'fight';
    splashAt(state, fish.x, VIEW.surfaceY, 30, 1.15);
    sfx.hookSet();
    say(state, `Hooked! A ${fish.species.name}. Hold to reel — ease off when it surges.`, 3.4);
    return true;
  }
  if (state.mode === 'wait') {
    // Striking at shadows scares the suitor off.
    if (state.suitor) {
      state.suitor.mood = 'flee';
      state.ambient.push(state.suitor);
      state.suitor = null;
      state.streak = 0;
      say(state, 'Too soon — you struck at a shadow.', 2.2);
      sfx.escape();
      scheduleSuitor(state);
    }
  }
  return false;
}

export function fightFishPos(state) {
  const fight = state.fight;
  const fish = fight.fish;
  const nearX = ANGLER.x + 150;
  const farX = Math.max(state.lure.x, nearX + 240);
  const x = lerp(nearX, farX, fight.dist) + Math.sin(state.time * 2.6 + fish.phase) * 14;
  const baseY = lerp(VIEW.surfaceY + 58, lureY(state), 0.55);
  const jumpY = fight.jump > 0 ? -Math.sin(fight.jump * Math.PI) * 118 : 0;
  return { x, y: baseY + jumpY + Math.sin(state.time * 3.1) * 6 };
}

function updateFight(state, dt, reeling) {
  const fight = state.fight;
  const fish = fight.fish;
  const species = fish.species;
  const cap = stats(state).tensionCap;
  fight.seconds += dt;
  fish.phase += dt * (4.5 + species.fight * 2.5);

  // Surge cycle: calm, a readable telegraph, then the run. Reading the
  // telegraph and easing off is the whole skill of the fight.
  fight.phaseTimer -= dt;
  if (fight.phaseTimer <= 0) {
    if (fight.phase === 'calm') {
      fight.phase = 'telegraph';
      fight.phaseTimer = 0.65;
      say(state, 'It is gathering itself… ease off!', 1.3);
    } else if (fight.phase === 'telegraph') {
      fight.phase = 'surge';
      fight.phaseTimer = range(state.rng, 0.8, 1.35) * (0.7 + species.fight * 0.45);
      sfx.surge();
      const pos = fightFishPos(state);
      splashAt(state, pos.x, VIEW.surfaceY, 24, 1.1);
    } else {
      fight.phase = 'calm';
      fight.phaseTimer = range(state.rng, 1.2, 2.4) / (0.6 + species.fight * 0.5);
    }
  }

  const surging = fight.phase === 'surge';
  if (reeling) {
    const gain = 0.085 * stats(state).reelSpeed * (1.25 - fight.stamina * 0.55);
    fight.dist -= gain * dt * (surging ? 0.25 : 1);
    fight.tension += dt * (surging ? 62 + species.fight * 46 : 17 + species.fight * 13);
    fight.stamina -= dt * 0.055 * (surging ? 0.4 : 1);
    fight.reelClickTimer -= dt;
    if (fight.reelClickTimer <= 0) {
      fight.reelClickTimer = 0.09;
      sfx.reelClick();
    }
  } else {
    fight.tension -= dt * 46;
    fight.dist += dt * (surging ? 0.055 + species.fight * 0.05 : 0.006);
    fight.stamina -= dt * (surging ? 0.045 : 0.008);
  }
  if (fight.phase === 'telegraph') fight.tension += dt * 6;
  fight.tension = clamp(fight.tension, 0, cap + 30);
  fight.dist = clamp(fight.dist, 0, 1.05);
  fight.stamina = clamp(fight.stamina, 0, 1);

  // Occasional leaps when the fish is close and still strong.
  fight.jumpTimer -= dt;
  if (fight.jumpTimer <= 0 && fight.jump === 0 && fight.dist < 0.55) {
    fight.jump = 0.0001;
    fight.jumpTimer = range(state.rng, 2.2, 4.2);
    const pos = fightFishPos(state);
    splashAt(state, pos.x, VIEW.surfaceY, 20, 1);
    sfx.splash(true);
  }
  if (fight.jump > 0) {
    fight.jump += dt * 1.5;
    if (fight.jump >= 1) fight.jump = 0;
  }

  if (fight.tension >= cap) {
    loseFish(state, 'snap');
  } else if (fight.dist <= 0.045 || (fight.stamina <= 0 && fight.dist < 0.3)) {
    landFish(state);
  } else if (fight.seconds > 75) {
    loseFish(state, 'escape');
  }
}

function loseFish(state, how) {
  const fish = state.fight ? state.fight.fish : state.suitor;
  if (how === 'snap') {
    state.snapped += 1;
    sfx.snap();
    say(state, `The line snapped! The ${fish.species.name} is gone.`, 3);
  } else {
    state.escaped += 1;
    sfx.escape();
    say(state, `It slipped the hook — the ${fish.species.name} escapes.`, 3);
  }
  if (fish) {
    fish.mood = 'flee';
    state.ambient.push(fish);
  }
  state.streak = 0;
  state.fight = null;
  state.suitor = null;
  state.mode = 'aim';
  afterAction(state);
}

function landFish(state) {
  const fish = state.fight.fish;
  const species = fish.species;
  const value = fishValue(species, fish.kg, state.streak);
  const entry = {
    speciesId: species.id,
    name: species.name,
    rarity: species.rarity,
    kg: fish.kg,
    cm: fishLengthCm(species, fish.kg),
    value,
    day: state.day,
    spot: spot(state).name,
    weather: weather(state).name,
  };
  const previousBest = state.log.reduce((best, e) => Math.max(best, e.kg), 0);
  state.caught = { ...entry, species, streak: state.streak, isBest: fish.kg > previousBest && state.log.length > 0 };
  state.log.push(entry);
  state.dayLog.push(entry);
  state.coins += value;
  state.dayCoins += value;
  state.lifetimeCoins += value;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.fight = null;
  state.suitor = null;
  state.mode = 'caught';
  splashAt(state, ANGLER.x + 150, VIEW.surfaceY, 34, 1.25);
  sparkleAt(state, ANGLER.x + 210, VIEW.surfaceY - 90, species.rarity >= 4 ? 44 : 22);
  sfx.splash(true);
  sfx.catchJingle(species.rarity);
  sfx.coin();
}

export function dismissCatch(state) {
  if (state.mode !== 'caught') return;
  state.caught = null;
  state.mode = 'aim';
  afterAction(state);
}

// --- Shop, spots and days ------------------------------------------------------

export function shopRows(state) {
  // Flattened shelf list the shop cursor walks: gear ladders, then the
  // Deep Channel boat trip while it is still locked.
  const rows = [];
  for (const shelf of SHOP) {
    const tier = state.gear[shelf.id];
    const next = shelf.tiers[tier + 1] || null;
    rows.push({
      kind: 'gear',
      shelf,
      tier,
      current: shelf.tiers[tier],
      next,
      cost: next ? next.cost : null,
      affordable: next ? state.coins >= next.cost : false,
    });
  }
  if (!state.unlockedSpots[2]) {
    rows.push({
      kind: 'spot',
      shelf: { id: 'channel', name: 'Boat trip', icon: 'boat' },
      current: { name: 'Rowing out', note: 'Cold water, heavy old fish' },
      next: { name: 'Deep Channel', note: 'Press 3 to fish the channel' },
      cost: SPOTS[2].unlockCost,
      affordable: state.coins >= SPOTS[2].unlockCost,
    });
  }
  return rows;
}

export function buyRow(state, row) {
  if (!row || row.cost === null) {
    sfx.denied();
    return false;
  }
  if (state.coins < row.cost) {
    sfx.denied();
    say(state, `Not enough coins — that is ${row.cost}, you hold ${state.coins}.`, 2.4);
    return false;
  }
  state.coins -= row.cost;
  if (row.kind === 'gear') {
    state.gear[row.shelf.id] += 1;
    say(state, `${row.next.name} is yours. ${row.next.note}.`, 3);
  } else {
    state.unlockedSpots[2] = true;
    say(state, 'The boatman nods. Deep Channel is open — press 3.', 3.4);
  }
  sfx.buy();
  addFloater(state, 980, 150, `-${row.cost} coins`, '#ffd97a', 24);
  return true;
}

export function switchSpot(state, index) {
  if (index === state.spotIndex) return;
  if (!state.unlockedSpots[index]) {
    sfx.denied();
    say(state, `${SPOTS[index].name} is locked — buy the boat trip in the shop (B).`, 3);
    return;
  }
  state.spotIndex = index;
  state.suitor = null;
  if (state.mode === 'wait' || state.mode === 'bite') state.mode = 'aim';
  seedAmbient(state);
  say(state, `${SPOTS[index].name}. ${SPOTS[index].blurb}.`, 3);
}

function afterAction(state) {
  if (state.dayOverPending && state.mode === 'aim') {
    state.dayOverPending = false;
    endDay(state);
  }
}

export function endDay(state) {
  const best = state.dayLog.reduce((top, e) => (!top || e.kg > top.kg ? e : top), null);
  state.lastDaySummary = {
    day: state.day,
    weather: weather(state).name,
    catches: state.dayLog.length,
    coins: state.dayCoins,
    bestName: best ? best.name : '—',
    bestKg: best ? best.kg : 0,
    totalKg: state.dayLog.reduce((sum, e) => sum + e.kg, 0),
  };
  state.mode = 'dayend';
  sfx.dayBell();
}

export function nextDay(state) {
  state.day += 1;
  // Weather turns with the days; dusk follows rain often enough to plan for.
  state.weatherIndex = intRange(state.rng, 0, WEATHERS.length - 1);
  state.dayLog = [];
  state.dayCoins = 0;
  state.dayTimeLeft = stats(state).daySeconds;
  state.streak = 0;
  state.suitor = null;
  state.fight = null;
  state.caught = null;
  seedAmbient(state);
  state.mode = 'aim';
  say(state, `Day ${state.day}: ${weather(state).name}. ${weather(state).note}.`, 4);
}

// --- The tick ------------------------------------------------------------------

export function updateGame(state, dt, input) {
  if (state.overlay) return;
  state.time += dt;

  // Particles, ripples and floaters age in every mode.
  state.particles = state.particles.filter((p) => state.time - p.born < p.life);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'drop' ? 620 : -30) * dt;
  }
  state.ripples = state.ripples.filter((r) => state.time - r.born < r.life + 0.2);
  state.floaters = state.floaters.filter((f) => state.time - f.born < f.life);
  updateAmbient(state, dt);

  const fishing = ['aim', 'charge', 'fly', 'wait', 'bite', 'fight'].includes(state.mode);
  if (fishing && !state.shotMode) {
    state.dayTimeLeft -= dt;
    if (state.dayTimeLeft <= 0) {
      state.dayTimeLeft = 0;
      if (state.mode === 'aim') endDay(state);
      else state.dayOverPending = true;
    }
  }

  switch (state.mode) {
    case 'charge':
      state.power += state.powerDir * dt * 1.15;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    case 'fly':
      updateFly(state, dt);
      break;
    case 'wait':
      updateWait(state, dt);
      break;
    case 'bite': {
      const fish = state.suitor;
      if (fish) {
        fish.phase += dt * 6;
        fish.x += (state.lure.x - fish.x) * Math.min(1, dt * 5);
        fish.y += (state.lure.y - fish.y) * Math.min(1, dt * 5);
      }
      state.biteWindow -= dt;
      if (state.biteWindow <= 0) {
        state.mode = 'wait';
        if (fish) {
          fish.mood = 'flee';
          state.ambient.push(fish);
          state.suitor = null;
        }
        state.streak = 0;
        sfx.escape();
        say(state, 'Missed it — the bite window closed.', 2.4);
        scheduleSuitor(state);
      }
      break;
    }
    case 'fight':
      updateFight(state, dt, input.reeling);
      break;
    default:
      break;
  }
}

// Clock face for the HUD: the day runs 06:00 to 20:00 whatever its length.
export function clockLabel(state) {
  const total = stats(state).daySeconds;
  const frac = clamp(1 - state.dayTimeLeft / total, 0, 1);
  const minutes = 6 * 60 + frac * 14 * 60;
  const hh = Math.floor(minutes / 60);
  const mm = Math.floor(minutes % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export { speciesById };
