# VIRELIA BELT SURVEY — Design Spec

## Game
**Virelia Belt Survey** — a 2D canvas space exploration game, original fiction, art and
names. You pilot the survey ship **SSV Kestrel** from **Haven Ring** station through the
Virelia star system: six uncharted worlds, an asteroid belt and two drifting ion storms.
Scan every world, mine Helium-3, Titanium and Water, and fill the survey catalog before
your fuel or hull runs out.

## Goal (win / lose)
- **Win:** scan all 6 planets into the catalog AND reach the cargo quotas
  (Helium-3 60, Titanium 60, Water 40).
- **Lose:** hull reaches 0 (asteroid hits, ion storms), or fuel reaches 0 while stranded
  far from Haven Ring for 20 seconds.

## Core loop
1. Thrust around the system (inertia + drift — you steer a real velocity, not a cursor).
2. Click a planet (or press Tab) to target it; fly into scan range.
3. Press **E** (or the SCAN button) to scan: 1.2 s, reveals the planet's survey entry and
   adds it to the catalog and the discovery log.
4. Fly closer and hold **Space** (or the MINE button) to mine the planet's resource.
   Each planet holds 4 deposits; each mine yields ~10 units.
5. Fuel drains on thrust and per scan. Dock at Haven Ring (fly close, press **R** or the
   REFUEL button) to refuel and repair hull.
6. Asteroids damage hull on impact; ion storms drain hull while inside them.
   Going further out pays off: the outer worlds hold the richest deposits.

## Controls
- **W / A / S / D** or **arrow keys**: thrust (up / left / down / right)
- **Mouse click on a planet**: set it as the survey target (shows range line + distance)
- **E** or SCAN button: scan the targeted planet in range
- **Space** (hold) or MINE button: mine the targeted planet in range
- **R** or REFUEL button: refuel + repair while docked at Haven Ring
- **Tab**: cycle target to the next unscanned planet
- **Enter**: launch from the title screen / restart after win or loss
- **P**: pause

## HUD (always visible)
- Top bar: Fuel gauge, Hull gauge, Helium-3 / Titanium / Water counts with quotas,
  mission clock, score, catalog progress (n/6).
- Left panel: current objective + targeted planet (name, distance, resource, deposits left).
- Right panel: discovery log — every scan and mining haul, timestamped.
- Bottom bar: control hints + action buttons (SCAN / MINE / REFUEL).

## World
- Star **Virelia** at the centre; 6 planets on slow orbits: Veyl (ember desert,
  Titanium), Nerith (ocean, Water), Caelum (gas giant, Helium-3), Drakka (volcanic,
  Titanium), Mirell (ice world, Water), Ostryn (ringed giant, Helium-3).
- ~26 drifting asteroids, 2 drifting ion-storm zones, Haven Ring station near the star.
- Deterministic seeded layout (same system every run); starfield parallax background.

## Files
- `SPEC.md` — this design
- `main.ts` — Node 22 entrypoint: copies `game/` + `screenshots/` to
  `MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with `buildDossier`
- `vendor/makefun-game.ts` — kit copy, unchanged
- `game/index.html` — page, HUD DOM, canvas
- `game/src/config.js` — constants, planets, quotas, discovery flavour text
- `game/src/state.js` — game state creation and reset
- `game/src/world.js` — deterministic system generation (stars, asteroids, storms)
- `game/src/physics.js` — thrust, drift, collisions, fuel/hull rules
- `game/src/render.js` — canvas drawing: star, planets, ship, asteroids, storms, labels
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — synthesized WebAudio blips (no audio files)
- `game/src/main.js` — game loop, scan/mine/refuel logic, HUD updates, win/lose
- `screenshots/` — 3 real renders of the game's own code
- `README.md` — entry readme with the three make.fun badges
