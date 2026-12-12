# 🔥 Cinderbound — a roguelike deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/kath2345/cinderbound-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/kath2345/cinderbound-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty **"Make the best roguelike deckbuilder game"**:
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

One knight. One deck. Nine floors of ash — and the Ash Sovereign at the crown.

## Play

Open `game/index.html` in desktop Chrome (fully offline, no network requests),
or serve it locally:

```sh
node serve.ts        # http://localhost:8080
```

## The game

- **Branching map** — 9 floors of battles, elites, campfires, merchants,
  mysteries and treasure, every road different, ending in a boss fight.
- **Deckbuilding** — 36 original cards (attacks, skills, powers), draft 1 of 3
  after every victory, upgrade at campfires, remove at the merchant.
- **Readable intents** — every enemy shows exactly what it will do next:
  block the big hits, race the buffers, respect the Final Pyre.
- **Combos** — Strength stacking, Burn ticks, Weak/Vulnerable, Block-as-damage,
  draw engines, energy bursts, exhaust synergies.
- **Relics** — 10 run-bending artifacts from elites, treasure and events.
- **Feel** — fanned hand with hover lift, floating damage numbers, screen
  shake, synthesized WebAudio sound (no audio files), drifting embers.
- **Keyboard** — `1`–`9` play cards, `E` ends the turn, `Esc` cancels, `M` mutes.

## Layout

- `game/index.html` + `game/style.css` — page and ash-and-ember styling
- `game/src/cards.js` — card pool, starter deck, relics
- `game/src/enemies.js` — creatures, intent cycles, encounter tables
- `game/src/map.js` — branching tower generation
- `game/src/combat.js` — turn/energy/pile/status engine
- `game/src/render.js` — every screen as DOM
- `game/src/audio.js` — synthesized sound effects and ember drone
- `game/src/main.js` — state machine, input, seeded screenshot scenes
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes dossier)
- `screenshots/` — real renders of the game in a browser

MIT licensed. All names, art direction and sounds are original.
