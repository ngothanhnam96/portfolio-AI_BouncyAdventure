// Turns a text map into a level: the tile grid plus every object, platform and pestle.

import { LEGEND, PICKUPS, R, SOLID, TILE as T } from "./tiles.js";

const OBJECTS = new Set(["P", "E", "o", "S", "C", "0", "1", "2", "3", "M", "N"]);

export const MOVER = { w: 64, h: 14, speedX: 120, speedY: 70, pause: 0.8 };
export const PESTLE = { head: 26, wait: 1.2, drop: 0.22, rest: 0.5, rise: 0.88 };
PESTLE.cycle = PESTLE.wait + PESTLE.drop + PESTLE.rest + PESTLE.rise;

/** Map lines: leading and trailing whitespace is ignored, empty lines are dropped. */
export function mapLines(text) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean);
}

/** `complete: false` lets a small test map leave out the exit and the secret. */
export function parseLevel(def, { complete = true } = {}) {
  const rows = mapLines(def.map);
  const H = rows.length;
  const W = Math.max(...rows.map((r) => r.length));
  const raw = rows.map((r) => r.padEnd(W, "."));
  const grid = new Array(W * H);
  const level = {
    id: def.id, name: def.name, world: def.world, par: def.par, chase: def.chase ?? null,
    hint: def.hint ?? "", W, H, grid,
    spawn: null, exits: [], seeds: [], secret: null, checkpoints: [], pickups: [], movers: [], crushers: [],
  };
  const at = (c, r) => (c < 0 || c >= W || r < 0 || r >= H ? "." : raw[r][c]);
  const centre = (c, r) => ({ x: c * T + T / 2, y: r * T + T - R, c, r });

  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const ch = raw[r][c];
      if (!(ch in LEGEND)) throw new Error(`${def.id}: unknown tile "${ch}" at ${c},${r}`);
      if (!OBJECTS.has(ch)) {
        grid[r * W + c] = ch;
        if (ch === "K") level.crushers.push({ col: c, row: r });
        continue;
      }
      // An object between two water tiles floats in water.
      grid[r * W + c] = at(c - 1, r) === "~" && at(c + 1, r) === "~" ? "~" : ".";
      const p = centre(c, r);
      if (ch === "P") {
        if (level.spawn) throw new Error(`${def.id}: two starts`);
        level.spawn = p;
      } else if (ch === "E") level.exits.push({ x: c * T, y: r * T - T, w: T, h: 2 * T, c, r });
      else if (ch === "o") level.seeds.push({ x: p.x, y: r * T + T / 2 });
      else if (ch === "S") {
        if (level.secret) throw new Error(`${def.id}: two secrets`);
        level.secret = { x: p.x, y: r * T + T / 2, c, r };
      } else if (ch === "C") level.checkpoints.push(p);
      else if (ch in PICKUPS) level.pickups.push({ x: p.x, y: r * T + T / 2, form: PICKUPS[ch] });
      else if (ch === "M" || ch === "N") level.movers.push({ axis: ch === "M" ? "x" : "y", col: c, row: r });
    }
  }
  if (!level.spawn) throw new Error(`${def.id}: no start (P)`);
  if (complete && !level.exits.length) throw new Error(`${def.id}: no exit (E)`);
  if (complete && !level.secret) throw new Error(`${def.id}: no secret (S)`);

  const blocks = (c, r) => c < 0 || c >= W || SOLID.has(grid[r * W + c]) || grid[r * W + c] === "|";
  level.movers = level.movers.map(({ axis, col, row }) => {
    if (axis === "x") {
      let lo = col;
      while (lo - 1 >= 0 && !blocks(lo - 1, row)) lo--;
      let hi = col;
      while (hi + 1 < W && !blocks(hi + 1, row)) hi++;
      const min = lo * T;
      const max = Math.max(min, (hi + 1) * T - MOVER.w);
      return { axis, min, max, start: Math.min(max, col * T), fixed: row * T + 4, speed: MOVER.speedX };
    }
    let lo = row;
    while (lo - 1 >= 0 && !blocks(col, lo - 1)) lo--;
    let hi = row;
    while (hi + 1 < H && !blocks(col, hi + 1)) hi++;
    return { axis, min: lo * T + 4, max: hi * T + 4, start: row * T + 4, fixed: col * T - T / 2, speed: MOVER.speedY };
  });

  level.crushers = level.crushers.map(({ col, row }) => {
    let floor = row + 1;
    while (floor < H && !SOLID.has(grid[floor * W + col])) floor++;
    return {
      col, row, x: col * T + 3, w: T - 6,
      top: (row + 1) * T, bottom: floor * T - PESTLE.head,
      phase: (col * 0.61) % PESTLE.cycle,
    };
  });

  level.dynamic = level.movers.length + level.crushers.length > 0;
  return level;
}

// ----------------------------------------------------------------------------- motion

/**
 * Top-left corner of a moving platform at time t. It travels end to end and waits
 * MOVER.pause seconds at each end, so there is time to step on. Horizontal ones set off
 * to the right, vertical ones upward; one placed at its far end waits there first.
 */
export function moverAt(m, t) {
  const len = m.max - m.min;
  let d = 0;
  if (len > 0) {
    const travel = len / m.speed;
    const cycle = 2 * (travel + MOVER.pause);
    const u0 = (m.axis === "x" ? m.start - m.min : m.max - m.start) / m.speed;
    const u = (((t + u0) % cycle) + cycle) % cycle;
    if (u < travel) d = u * m.speed;
    else if (u < travel + MOVER.pause) d = len;
    else if (u < 2 * travel + MOVER.pause) d = len - (u - travel - MOVER.pause) * m.speed;
  }
  return m.axis === "x" ? { x: m.min + d, y: m.fixed } : { x: m.fixed, y: m.max - d };
}

/** Top of a pestle's head at time t: waits up, drops, rests on the floor, rises. */
export function pestleAt(k, t) {
  let u = (((t + k.phase) % PESTLE.cycle) + PESTLE.cycle) % PESTLE.cycle;
  const span = k.bottom - k.top;
  if (u < PESTLE.wait) return k.top;
  u -= PESTLE.wait;
  if (u < PESTLE.drop) return k.top + span * (u / PESTLE.drop) ** 2;
  u -= PESTLE.drop;
  if (u < PESTLE.rest) return k.bottom;
  u -= PESTLE.rest;
  return k.bottom - span * (u / PESTLE.rise);
}
