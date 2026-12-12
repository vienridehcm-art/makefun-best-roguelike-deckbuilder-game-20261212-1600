# makefun-best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/vienridehcm-art/makefun-best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/vienridehcm-art/makefun-best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Ember Ledger — Cards of the Sunken Vault** — a complete original roguelike deckbuilder: **90 cards** (36 shared + 18 per hero, attacks/skills/powers, upgrades, exhaust and ethereal), **48 foes** (36 regulars, 9 elites, 3 act bosses × 2 phases) with **telegraphed intents**, **42 relics**, **14 choice events**, **12 potions**, **3 heroes** with different decks, **3 acts × 15-row branching maps** (combat / elite / event / shop / rest / treasure / boss), **24 feats**, and three modes — Standard, Daily Vault and **Ascension 1–10**.

Combat is the real loop: 3 energy a turn, a 5-card hand, draw/discard/exhaust piles, Block, Strength/Dexterity, Weak/Vulnerable, Poison/Burn (ticks ignore Block and Vulnerable, both ways)/Regen/Thorns, click-to-target, potions, and a red intent bubble over every foe so every turn is a plan. Win fights to draft 1 of 3 cards, take relics from elites and bosses, buy and remove cards at shops, heal or upgrade at rest sites, gamble on events, and kill **THE LAST PAGE** at the end of Act III. Every run is seeded and reproducible. All art is drawn in code on canvas and all sound is WebAudio oscillators — no files, no network, no libraries.

Competition page: https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome, pick a hero, begin the run
node game/src/selftest.js   # headless bot plays whole runs through the real handlers
```

## How to play

- **Map:** click a glowing room; every path ends at the act boss
- **Combat:** click a card, then click a foe (single-foe fights auto-target); read the INTENT bubbles first
- **Keys:** 1–9 select card · E/Space end turn · M map · D deck · H help · P pause · Esc close
- **Drafting:** after each win choose 1 of 3 cards (or skip); shops sell cards/relics/potions and remove cards
- **Rest:** heal 30% or upgrade a card; events trade HP/gold for relics, cards and upgrades

## Source layout

- `game/src/config.js` — heroes, acts, modes, ascension, room kinds, feats
- `game/src/cards.js` — all 90 cards as data, upgrades, generated card text
- `game/src/enemies.js` — 48 foes and their intent move cycles
- `game/src/relics.js` — 42 relics, 12 potions, 14 events
- `game/src/mapgen.js` — seeded branching maps, reachability proofs
- `game/src/engine.js` — run/combat/shop/rest/event handlers (no DOM)
- `game/src/render.js` — canvas art for every screen, cards, figures, HUD
- `game/src/input.js` — mouse/keyboard routing into the engine handlers
- `game/src/sounds.js` — WebAudio oscillator effects
- `game/src/shots.js` / `game/src/selftest.js` — screenshot staging and the bot self-test

---

<sub>Entered on [make.fun](https://make.fun/?ref=vckb6aay&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
