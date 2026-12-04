# Virelia Belt Survey

[![Make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ASEP9929/makefun-space-exploration-game-20261204-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ASEP9929/makefun-space-exploration-game-20261204-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot the survey ship **SSV Kestrel** through the uncharted Virelia star system.
Scan all six worlds, mine Helium-3, Titanium and Water to quota, dodge asteroids and
ion storms — and bring the catalog home. An original 2D canvas game built for the
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
bounty on make.fun ($175, top 50).

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome — no
build step, no network requests, no accounts.

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

## Controls

- **WASD / arrow keys** — thrust (with real inertia and drift)
- **Click a planet** — set it as your survey target
- **E** or the SCAN button — scan the targeted planet in range
- **Space** (hold) or the MINE button — mine the targeted planet in range
- **R** (hold) at Haven Ring — refuel and repair
- **Tab** — cycle to the next unscanned world · **P** — pause · **Enter** — launch / restart

## Win / lose

- **Win:** scan all 6 worlds into the catalog AND reach the cargo quotas
  (Helium-3 60, Titanium 60, Water 40).
- **Lose:** hull reaches 0, or fuel reaches 0 while stranded far from Haven Ring.

## The system

| World | Kind | Resource |
|---|---|---|
| Veyl | Ember Desert | Titanium |
| Nerith | Ocean World | Water Ice |
| Caelum | Gas Giant | Helium-3 |
| Drakka | Volcanic World | Titanium |
| Mirell | Ice World | Water Ice |
| Ostryn | Ringed Giant | Helium-3 |

Every scan reveals a discovery that lands in the ship's log — a buried relay, a
bioluminescent tide, a storm-eye vent. The further out you fly, the richer the
deposits, and the thinner your fuel margin back to Haven Ring.

## Files

- `SPEC.md` — the full design
- `main.ts` — Node 22 entrypoint: copies `game/` + `screenshots/` to
  `MAKEFUN_OUTPUT_DIR` and writes `dossier.json` via `buildDossier`
- `game/` — the playable game (plain HTML/CSS/JS, canvas 2D, no libraries)
- `screenshots/` — real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
