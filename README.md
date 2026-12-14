[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/LILI1211/thornwall-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/LILI1211/thornwall-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

# THORNWALL BANNER — hold the gate or lose the village: 4 chapters, 5 hero classes, 6 foe types, 11 abilities, 8 terrains, counterattacks, stun & poison, powder bombs, reinforcements, a scoring enemy AI, 3 difficulties

Five heroes — Ser Aldric the Knight, Wren the Archer, Lyra the Mage,
Mira the Cleric and Kael the Rogue — defend the village of Thornwall
against Warchief Ghorza's goblin horde. Four chapters carry the fight
from the village gate, across a contested river and into the warchief's
camp, ending with a night assault on her stronghold before she can
burn Thornwall at dawn.

Built for the make.fun bounty "Make the best turn-based tactics game"
(https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
The game is original — its own idea, art, sounds and names — and runs
fully offline in a desktop browser from static files. No network
requests, no external assets: every figure is drawn on canvas and every
sound is synthesized with WebAudio.

## Play

Open `game/index.html` in desktop Chrome. That is the whole install.

- Click a hero: blue tiles show where they can move (Dijkstra range
  with terrain costs), red rings mark foes they can strike after
  moving, and a dotted path previews the route.
- Move, then choose Attack, the hero's Ability, Wait, or Undo move.
- Hover a target to see the damage forecast: damage, hit chance,
  crit chance, whether the blow is lethal, and the counterattack
  coming back at you.
- When every hero has acted, the horde takes its phase. Defeat every
  foe to win the chapter; lose all five heroes and Thornwall falls.
- Keyboard: arrows/WASD move the cursor, Enter selects/confirms,
  Esc cancels or undoes a move, Tab jumps to the next ready hero,
  1–4 pick action-menu entries, Space ends the turn, H help, M mute.

## The fight

- **4 chapters** — The Village Gate, River Ambush, Warchief's Camp,
  and the finale, The Stronghold at Night, fought under a night sky
  with torch-lit houses. Each chapter ends in clear victory or
  defeat, with reinforcements arriving mid-battle in later chapters.
- **5 hero classes** with cooldown abilities: Shield Bash (stun),
  Piercing Shot (ignores all DEF), Fireball (plus-shaped blast),
  Mend (heal), Shadow Strike (guaranteed critical).
- **6 foe types**: spear goblins who punish the wounded, poison
  archers, a healing shaman, an ogre brute, powder-bomb sappers
  whose lobbed bombs blast clustered heroes, and Warchief Ghorza
  herself, cleaving every adjacent hero at once.
- **8 terrains** that change plans: forest (+2 DEF, +15 avoid),
  hills (+1 DEF/ATK, +1 range for shooters), village tiles that heal
  heroes each round, roads, and impassable river, walls and houses.
  Foes block movement; allies can be passed through.
- **A scoring enemy AI**: every foe evaluates every reachable tile
  against every action — expected damage, kills, focus fire on the
  wounded and on your healer, counterattack risk, exposure to your
  next phase, terrain cover, screening the shaman and sappers, bomb
  placement against clustered heroes, and retreating when badly hurt.
- **Readable combat**: damage forecasts before you commit, miss
  reasons in the battle log ("Wren misses Goblin Archer (72% —
  forest cover)"), counterattacks at half damage, stun and poison
  tracked on the unit card and turn-order strip.
- **3 difficulties** — Story, Normal (the intended fight) and Hard —
  scaling foe health and attack.

## Screenshots

- `screenshots/1-move-range.jpg` — cover: mid-battle movement range,
  attackable foes ringed, turn order, unit card and battle log.
- `screenshots/2-forecast.jpg` — damage forecast panel with hit,
  crit and counterattack before committing.
- `screenshots/3-fireball.jpg` — Chapter IV at night: fireball blast
  preview over two goblins and a powder-bomb sapper.
- `screenshots/4-victory.jpg` — finale victory screen with the
  surviving heroes and battle statistics.

All four are real renders of the game's own code at 1280×800.

## Source layout

The game is plain JavaScript split into single-purpose modules under
`game/js/`, loaded by a small `game/index.html` shell:

- `core.js` — canvas, board geometry, seeded RNG, helpers.
- `data.js` — 8 terrains, 11 unit classes with abilities, 4 chapters,
  3 difficulties.
- `state.js` — battle state, unit creation, new-game setup, log.
- `audio.js` — WebAudio-synthesized sound effects.
- `rules.js` — Dijkstra movement, damage forecast, strikes and
  counters, all 11 abilities, animation queue.
- `ai.js` — the scoring enemy AI and phase flow.
- `bot.js` — a sensible-player bot used for headless balance tests.
- `render-terrain.js` — terrain tile painting.
- `render-units.js` — humanoid figure painter for all 11 classes,
  board highlights, blast previews, night treatment for Chapter IV.
- `ui.js` — top bar, objective tracker, unit card, battle log,
  turn-order strip, action menu, forecast panel, banners.
- `screens.js` — title, chapter/difficulty pickers, help, end screens.
- `input.js` — mouse/keyboard input, frame loop, playtest hooks.

`main.ts` (Node 22) is the entrypoint: it copies `game/` and
`screenshots/` into the output directory and writes `dossier.json`
describing the entry. `vendor/makefun-game.ts` is the make.fun kit
file, copied unchanged. `serve.ts` is a tiny static server for local
playtesting.

## Develop

```sh
node serve.ts            # serve game/ locally for playtesting
node main.ts             # build the entry dossier into ./output
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Balance was verified with headless bot battles across every chapter
and difficulty: sensible play wins on Normal, careless play loses,
Story is forgiving and Hard is hard.

## License

MIT — see `LICENSE`.
