# Lanternmere

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/shieui/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/shieui/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A dawn-lake fishing game for the desktop browser. You fish from a lantern-lit
dock on Lanternmere, a mountain lake that turns through clear dawns, mist,
soft rain and golden dusks. Aim with the mouse, hold to charge the cast,
release to throw, then work the lure through three depth zones — shallows,
mid-water and the deep channel — while twelve species decide whether you are
worth their time. When one bites you get a heartbeat to set the hook, and
then the real game: a tension fight you read rather than mash. Reel while it
rests, ease off when it gathers to surge, or the line snaps and the streak
dies with it.

Every catch is counted on a species card (weight, length, rarity, value with
streak bonus) and written into the logbook. Coins buy rod, line, lure and
lantern upgrades in the tackle shop, and eventually the boat trip to the Deep
Channel, where glacier char, old sturgeon and the Lantern Leviathan live.
Days are timed by the daylight bar; at dusk the day is weighed — fish, kilos
and coins — and tomorrow's weather reshuffles which fish are feeding where.

- 12 original species with their own colours, patterns, depths and fight
- 3 spots (Reed Shallows, Lantern Dock, unlockable Deep Channel), 4 weathers
- Cast power meter with aim arc, lure depth control, nibble-and-bite timing
- Surge-telegraphed tension fights, leaping fish, snapping lines, streaks
- Logbook, tackle shop with four upgrade ladders, day cycle with summaries
- All art drawn in canvas, all sound synthesised with WebAudio — no assets,
  no libraries, no network requests; the game plays fully offline

## Controls

- Mouse aims · hold Space / mouse to charge · release to cast
- W/S (or ↑/↓) lure depth · A/D jiggle · R reel in empty
- Space / click the instant the bite flashes to set the hook
- Hold to reel during the fight; release through a surge
- 1/2/3 switch spots · B logbook & shop · H help · P pause · M mute

## Run it

Serve the `game/` folder with any static file server and open it in a desktop
browser, for example:

```sh
cd game && python3 -m http.server 8080
# then open the local address it prints
```

Or hand the entry in exactly as the grader does (Node 22, standard library
only): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/`
and `screenshots/` into `out/` and writes `out/dossier.json`.

Screenshot scenes are staged deterministically with query parameters, e.g.
`?shot=cover`, `?shot=reeling`, `?shot=catch`, `?shot=log` (see `shots.json`).

## Layout

- `game/src/species.js` — the catalogue: species, spots, weathers, shop
- `game/src/world.js` — simulation: casting, bites, fights, ledger, days
- `game/src/scenery.js` — sky, water, dock, angler, line and lure
- `game/src/paint.js` — shared helpers and the painted fish
- `game/src/panels.js` — title, catch card, logbook-and-shop, day summary
- `game/src/render.js` — frame composition and HUD
- `game/src/audio.js` — synthesised WebAudio sound, no audio files
- `game/src/main.js` — input, frame loop, screenshot staging
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — the kit's dossier builder

MIT licensed; see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=6vamqe3w&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
