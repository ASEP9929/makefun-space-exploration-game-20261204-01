// VIRELIA BELT SURVEY — config.js
// Constants, the six worlds of the Virelia system, quotas and discovery text.
// All names, art and fiction are original to this game.

export const WORLD_WIDTH = 4800;
export const WORLD_HEIGHT = 3600;
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 600;

export const SHIP_THRUST = 420; // px/s^2
export const SHIP_MAX_SPEED = 340; // px/s
export const SHIP_DRAG = 0.35; // 1/s velocity damping
export const SHIP_RADIUS = 14;

export const FUEL_MAX = 100;
export const FUEL_THRUST_PER_SEC = 5;
export const FUEL_SCAN_COST = 2;
export const HULL_MAX = 100;
export const ASTEROID_HIT_DAMAGE = 9;
export const STORM_HULL_PER_SEC = 4;
export const REFUEL_PER_SEC = 30;
export const REPAIR_PER_SEC = 6;

export const SCAN_RANGE = 240; // beyond planet radius
export const SCAN_SECONDS = 1.2;
export const MINE_RANGE = 110; // beyond planet radius
export const MINE_SECONDS = 2.4;
export const MINE_YIELD_MIN = 8;
export const MINE_YIELD_MAX = 13;
export const DEPOSITS_PER_PLANET = 4;
export const STATION_DOCK_RANGE = 170;
export const STRANDED_SECONDS = 20;

export const QUOTAS = { he3: 60, ti: 60, h2o: 40 };

export const RESOURCES = {
  he3: { label: 'Helium-3', short: 'He-3', color: '#7fe7ff' },
  ti: { label: 'Titanium', short: 'Ti', color: '#ffb454' },
  h2o: { label: 'Water Ice', short: 'H2O', color: '#6ea8ff' },
};

// Planets: orbit radius from the star, start angle, orbital speed, body radius,
// base colour, resource, and the flavour discovery their scan reveals.
export const PLANETS = [
  {
    id: 'veyl', name: 'Veyl', kind: 'Ember Desert', resource: 'ti',
    orbit: 520, angle: 0.6, speed: 0.020, radius: 46,
    color: '#c96a3b', dark: '#7a3a1e', accent: '#ffb454',
    discovery: 'Buried relay of the First Cartographers hums beneath the dunes.',
  },
  {
    id: 'nerith', name: 'Nerith', kind: 'Ocean World', resource: 'h2o',
    orbit: 760, angle: 2.4, speed: 0.016, radius: 58,
    color: '#2e7fc2', dark: '#123f6b', accent: '#6ea8ff',
    discovery: 'Bioluminescent tide-pools pulse in a slow, shared rhythm.',
  },
  {
    id: 'caelum', name: 'Caelum', kind: 'Gas Giant', resource: 'he3',
    orbit: 1080, angle: 4.4, speed: 0.012, radius: 92,
    color: '#d8b26a', dark: '#8a6a2e', accent: '#7fe7ff',
    discovery: 'Storm-eye clouds vent harvestable Helium-3 in long ribbons.',
  },
  {
    id: 'drakka', name: 'Drakka', kind: 'Volcanic World', resource: 'ti',
    orbit: 1420, angle: 1.2, speed: 0.009, radius: 52,
    color: '#8a2f2f', dark: '#4a1414', accent: '#ff7a4d',
    discovery: 'Obsidian glass fields record a lava flow older than the star.',
  },
  {
    id: 'mirell', name: 'Mirell', kind: 'Ice World', resource: 'h2o',
    orbit: 1720, angle: 3.5, speed: 0.007, radius: 50,
    color: '#bfe3f2', dark: '#5d8aa5', accent: '#dff6ff',
    discovery: 'A subglacial ocean vent breathes warm water through the ice.',
  },
  {
    id: 'ostryn', name: 'Ostryn', kind: 'Ringed Giant', resource: 'he3',
    orbit: 2050, angle: 5.5, speed: 0.005, radius: 78,
    color: '#a98fd0', dark: '#5b4385', accent: '#e3c9ff',
    discovery: 'Ring shepherd moonlets herd glittering ice into perfect arcs.',
  },
];

export const ASTEROID_COUNT = 26;
export const STAR_COUNT = 260;

export const STORMS = [
  { x: 1500, y: 900, rx: 320, ry: 210, drift: 0.05 },
  { x: 3300, y: 2600, rx: 380, ry: 240, drift: -0.04 },
];

export const STATION = { name: 'Haven Ring', x: 2400, y: 1500, radius: 34 };
export const STAR = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, radius: 150 };

export const SHIP_START = { x: 2400, y: 1780 };

// Seeded RNG seed so every run builds the same system.
export const WORLD_SEED = 20261204;
