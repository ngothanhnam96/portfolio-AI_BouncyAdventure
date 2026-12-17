// Tile size, the fixed timestep, the hero's forms and what every map character means.

export const TILE = 32;
export const DT = 1 / 120; // physics runs at 120 steps a second, whatever the screen does
export const R = 11; // half-size of the hero's collision box (22 × 22 px)

export const COYOTE = 0.1; // seconds after leaving a ledge when a jump still works
export const BUFFER = 0.12; // seconds a jump press is remembered before landing
export const PAD = 1060; // launch speed of a drum (trống)

// Every form changes the physics. Speeds are px/s, accelerations px/s².
// water: "float" bobs at the surface, "sink" walks the bottom, "rise" shoots up.
export const FORMS = {
  normal: {
    name: "Bưởi", run: 235, accel: 1500, airAccel: 1050, decel: 900, airDecel: 320,
    gravity: 1800, jump: 620, maxFall: 900, wind: 1, bounce: 0.38, pad: 1, water: "float",
  },
  stone: {
    name: "Bưởi Đá", run: 175, accel: 1100, airAccel: 750, decel: 1700, airDecel: 300,
    gravity: 2400, jump: 520, maxFall: 950, wind: 0, bounce: 0, pad: 0.8, water: "sink",
  },
  balloon: {
    name: "Bưởi Bóng", run: 195, accel: 1100, airAccel: 950, decel: 800, airDecel: 260,
    gravity: 700, jump: 400, maxFall: 150, wind: 2.2, bounce: 0.5, pad: 0.62, water: "rise",
  },
  sticky: {
    name: "Bưởi Xôi", run: 215, accel: 1500, airAccel: 1050, decel: 1500, airDecel: 400,
    gravity: 1800, jump: 600, maxFall: 900, wind: 0.8, bounce: 0.08, pad: 1, water: "float", sticky: true,
  },
};

// Pickup characters and the form they give. "0" washes the hero back to normal.
export const PICKUPS = { 0: "normal", 1: "stone", 2: "balloon", 3: "sticky" };

export const SOLID = new Set(["#", ">", "<", "X", "B", "K"]);

/**
 * The map legend. Maps are text: one character per 32 px tile.
 * Object characters (P E o S C 0–3 M N) leave water behind them when they sit between two
 * water tiles, so seeds and pickups can float in a pond.
 */
export const LEGEND = {
  ".": "empty",
  "#": "ground",
  "=": "one-way ledge (jump up through it, hold ↓ to drop)",
  "/": "slope rising to the right",
  "\\": "slope rising to the left",
  "^": "floor spikes (bamboo stakes)",
  v: "ceiling spikes",
  "~": "water",
  ">": "conveyor carrying right",
  "<": "conveyor carrying left",
  R: "wind blowing right",
  L: "wind blowing left",
  U: "updraft",
  X: "cracked block: Bưởi Đá breaks it by landing on it",
  B: "drum (trống) that launches the hero",
  F: "fake wall: looks solid, is not (secrets hide behind it)",
  "|": "stop marker for moving platforms (invisible)",
  M: "platform moving left–right",
  N: "platform moving up–down",
  K: "rice pestle (chày giã gạo) that pounds down from this beam",
  C: "checkpoint",
  E: "exit gate (cổng làng)",
  P: "start",
  o: "lotus seed (hạt sen)",
  S: "the level's secret clay toy (tò he)",
  0: "well water: back to normal form",
  1: "pebble: Bưởi Đá, heavy, sinks, breaks cracked blocks",
  2: "balloon: Bưởi Bóng, floaty, rides the wind",
  3: "sticky rice: Bưởi Xôi, clings to and climbs walls",
};
