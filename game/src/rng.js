// Deterministic seeded randomness for Lanternmere.
//
// Every random choice in the game flows through one of these generators, so
// a seed fully decides a day on the lake. Normal play seeds from the clock;
// the screenshot staging modes seed from a fixed number, which makes each
// staged frame reproducible render after render.

export function makeRng(seed) {
  // mulberry32: tiny, fast, and good enough for fish behaviour.
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, low, high) {
  return low + rng() * (high - low);
}

export function intRange(rng, low, high) {
  return Math.floor(range(rng, low, high + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function chance(rng, probability) {
  return rng() < probability;
}

// Weighted choice over entries shaped { weight, ... }: used to draw a
// species from the pool a spot, depth and weather make available.
export function weightedPick(rng, entries) {
  let total = 0;
  for (const entry of entries) total += Math.max(0, entry.weight);
  if (total <= 0) return entries[0];
  let roll = rng() * total;
  for (const entry of entries) {
    roll -= Math.max(0, entry.weight);
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1];
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
