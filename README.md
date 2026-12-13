# Sunspire Tactics — 6 hero classes, 7 enemy kinds, 6 missions, boss finale, skirmish + endless

[![competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mikeytenji/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mikeytenji/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Six dawn heroes. One stolen sun. **Sunspire Tactics** is an original turn-based
tactics game for keyboard and mouse, built as plain static files with no network,
no CDN and no build step: open `game/index.html` in desktop Chrome and play offline.

## Content

- **6 hero classes**, each with a unique ability on cooldown: Vanguard (Shield Wall),
  Lancer (Sky Pierce), Archer (Rain of Arrows), Pyromancer (Ember Nova + Burn),
  Cleric (Dawn Mend + cleanse), Shade Rogue (Venom Step + Poison).
- **7 enemy kinds** with real AI that moves, seeks cover and attacks: Ash Husk,
  Thorn Stinger, Crag Brute, Mire Spitter, Pale Wraith, Ember Cultist and the
  **Sun-Eater Golem** boss.
- **6 campaign missions** on three hand-made maps, plus a **daily-seed skirmish**
  and an **endless wave** mode.
- **8 terrain types** that change the plan: meadow, pine forest (cover), sun hill
  (high ground), glass ruin (heavy cover), river (blocks), bridge, ember crack
  (hazard) and sun shrine (heals).
- Action points (move + action), exact **damage forecast** before every attack
  (damage, hit %, crit %, cover, high ground, lethal check), status effects
  (burn, poison, stun, slow, shield), undo-move, turn-order strip, battle log
  that explains every miss, and a graded victory screen (score, S–D grade,
  per-mission statistics).

## How to play

Click a hero (or Tab / keys 1–6) — blue tiles are movement, red tiles are attack
range. Hover a foe for the forecast, click to attack. **Q** arms the ability,
**U** undoes the last move, **E** or Space ends the turn, arrow keys/WASD move
the cursor and Enter confirms. Forest and ruins protect, hills empower, ember
cracks burn anyone who crosses, shrines heal. Defeat every enemy to win the
mission; lose all six heroes and the dawn falls.

## Layout

- `game/index.html` + `game/style.css` + `game/src/` (`data.js` classes/missions,
  `engine.js` grid/combat/AI, `render.js` poster/board/panels, `main.js` input).
- `main.ts` copies `game/` and `screenshots/` to the output directory and writes
  `dossier.json` via the vendored `vendor/makefun-game.ts`.
- `screenshots/` holds real renders of the running game; the first by name is the cover.
