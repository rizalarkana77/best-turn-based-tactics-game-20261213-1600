# ⚔ Cinder Banner Tactics

![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/rizalarkana77/best-turn-based-tactics-game-20261213-1600/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/rizalarkana77/best-turn-based-tactics-game-20261213-1600/reward.svg)

A complete, original **turn-based tactics game** built for the
[make.fun](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
"best turn-based tactics game" competition. It runs in a desktop browser
from static files with **zero network requests** — open `game/index.html`
or run `node serve.ts` and visit <http://127.0.0.1:8471/>.

![Cover — bridge clash with move range, attack brackets and turn order](screenshots/1-cover.png)

## The game

Six heroes — **Knight, Archer, Mage, Cleric, Rogue, Cavalry** — fight a
three-stage campaign (Ember Ford → Ruins of Vhal → Throne of Ash) against
raiders, brutes, dark archers, warlocks, cultists and the boss **Warlord
Vex**. Every map ends: rout the enemy, or cut down the Warlord himself.

- **Initiative turn order** — units act one at a time in SPEED order, shown
  in the strip at the top; the fastest hero strikes first.
- **Move + strike** — blue tiles are movement (terrain costs apply), red
  brackets are weapon range, hover previews the path *and* the range from
  the destination tile. Attack without moving, or undo a move before
  committing.
- **Damage forecast before every strike** — exact DMG / HIT / CRIT plus the
  counterattack, and misses explain themselves ("Missed — forest cover!").
- **Terrain that changes plans** — forest cover (+2 DEF, +20 avoid), hills
  (+1 ATK, +1 range for bows & spells), forts and the throne heal 5 HP a
  turn, ruins shelter, rivers block — hold the bridge.
- **Signature abilities on cooldown** — Shield Wall, Arrow Volley, Meteor,
  Sanctuary, Poison Blade, Cinder Charge; enemies answer with Cleave,
  Hex Bolt and the Warlord's Ashen Slam.
- **Status effects & combos** — poison, burn, shield, haste; rogue backstab
  crits (+30 from behind), cavalry charge rewards a long run-up, AoE
  punishes clusters.
- **Enemy AI** — scores every reachable tile: expected damage, kill
  bonuses, focus-fire on the wounded and the healer, terrain cover, and
  the danger of hero counter-threats. Hover an enemy to see its full
  danger zone.
- **Campaign progression** — heroes level up between stages (+3 HP, +1 ATK),
  par-round star ratings, per-hero damage/kill report card, victory and
  defeat screens, main menu, pause, help, synthesized WebAudio sound with
  mute.
- **Keyboard + mouse** — click to move/strike, hover previews; arrows/WASD
  cursor, Enter confirm, Esc cancel, Tab cycle targets, 1 attack,
  2 ability, U undo, E wait, H help, M mute, P pause.

## Screenshots

| Damage forecast | Meteor targeting | Stage clear |
| --- | --- | --- |
| ![Forecast](screenshots/2-forecast.png) | ![Meteor](screenshots/3-meteor.png) | ![Victory](screenshots/4-victory.png) |

Screenshots are deterministic states of the real game:
`game/index.html?scene=cover|forecast|ability|victory`.

## Source layout

One responsibility per file, plain scripts (no build step, works from
`file://`):

- `game/js/data.js` — terrain rules, classes, abilities, statuses
- `game/js/maps.js` — the three campaign stages
- `game/js/units.js` — unit instances, facing, effective stats
- `game/js/board.js` — Dijkstra movement, ranges, threat maps
- `game/js/combat.js` — forecasts, strike resolution, upkeep, outcomes
- `game/js/ai.js` — enemy activation planner
- `game/js/sprites.js` — vector unit art, one silhouette per class
- `game/js/render.js` — procedural terrain tiles, overlays, FX
- `game/js/ui.js` — HUD, turn-order strip, forecast panel, overlays
- `game/js/input.js` — mouse + keyboard
- `game/js/audio.js` — synthesized WebAudio SFX (no audio files)
- `game/js/scenes.js` — deterministic showcase states for screenshots
- `game/js/main.js` — state machine and turn flow

`main.ts` copies `game/` + `screenshots/` to the output directory and
writes `dossier.json` using the vendored make.fun kit helper in `vendor/`.

## License

MIT — see [LICENSE](LICENSE).
