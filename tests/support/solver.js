// A search bot: best-first search over the real physics, so a path it finds is a path a player
// can take. Each move holds one of six inputs (left / none / right, with or without jump) for
// a few steps. States are merged on a coarse grid of position, speed and form; merging can
// only make the search miss a path, never invent one, because the answer is replayed exactly.

import { cloneRun, createRun, step } from "../../src/core/game.js";
import { MOVER, PESTLE } from "../../src/core/level.js";
import { SOLID, TILE as T } from "../../src/core/tiles.js";

export const ACTIONS = [];
for (const h of [-1, 0, 1]) {
  for (const jump of [false, true]) ACTIONS.push(Object.freeze({ left: h < 0, right: h > 0, jump, down: false }));
}
// The last move is "wait": no input for four times as long, so waiting for a boat is cheap.
ACTIONS.push(Object.freeze({ left: false, right: false, jump: false, down: false }));
export const SPAN = [1, 1, 1, 1, 1, 1, 4];

/**
 * Tile distance to the target, walking backwards from it. Moving up into a cell only counts
 * where a player could get there: within jump height of something to stand on, or near a
 * lift (a drum's column, an updraft, water, a wall to climb, a moving platform's track).
 * It is only a guide for the search; every path is still checked by the real physics.
 */
export function distanceField(level, tc, tr) {
  const { W, H, grid } = level;
  const at = (c, r) => (c < 0 || c >= W ? "#" : r < 0 || r >= H ? "." : grid[r * W + c]);
  const open = (c, r) => {
    const ch = at(c, r);
    return (!SOLID.has(ch) || ch === "X") && ch !== "^" && ch !== "v";
  };
  const support = (ch) => (SOLID.has(ch) && ch !== "K") || ch === "=" || ch === "~" || ch === "/" || ch === "\\";
  const lift = new Uint8Array(W * H);
  const mark = (c, r) => { if (c >= 0 && c < W && r >= 0 && r < H) lift[r * W + c] = 1; };
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const ch = at(c, r);
      // Air height: open cells straight down to something to stand on.
      let h = 0;
      while (h <= 4 && r + h + 1 < H && !support(at(c, r + h + 1))) h++;
      if (h <= 3) mark(c, r);
      if (ch === "B") for (let k = 1; k <= 11; k++) for (let d = -2; d <= 2; d++) mark(c + d, r - k);
      if (ch === "U" || ch === "~") for (let k = 0; k <= 3; k++) mark(c, r - k);
      if (ch === "R" || ch === "L") mark(c, r);
      if (SOLID.has(ch) && level.pickups.some((k) => k.form === "sticky")) { mark(c - 1, r); mark(c + 1, r); }
      if (SOLID.has(ch) && !SOLID.has(at(c, r - 1))) { mark(c - 1, r - 1); mark(c + 1, r - 1); mark(c - 1, r); mark(c + 1, r); }
    }
  }
  for (const m of level.movers) {
    const c0 = Math.floor((m.axis === "x" ? m.min : m.fixed) / T);
    const c1 = Math.floor(((m.axis === "x" ? m.max : m.fixed) + 64) / T);
    const r0 = Math.floor((m.axis === "x" ? m.fixed : m.min) / T) - 4;
    const r1 = Math.floor((m.axis === "x" ? m.fixed : m.max) / T);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) mark(c, r);
  }
  // Sideways through the air only within a jump's reach (4 tiles) of somewhere reachable.
  const reach = new Uint8Array(W * H);
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (!lift[r * W + c]) continue;
      for (let d = -4; d <= 4; d++) if (c + d >= 0 && c + d < W) reach[r * W + c + d] = 1;
    }
  }
  const dist = new Float64Array(W * H).fill(Infinity);
  const queue = [tr * W + tc];
  dist[tr * W + tc] = 0;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const c = i % W;
    const r = (i - c) / W;
    // Reverse step: the player moves from (nc, nr) into (c, r).
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= W || nr < 0 || nr >= H) continue;
      const j = nr * W + nc;
      if (dist[j] !== Infinity || !open(nc, nr)) continue;
      if (dr === 1 && !lift[i]) continue; // moving up into (c, r) needs a way up
      if (dr === 0 && !reach[i]) continue; // and sideways needs something within a jump
      dist[j] = dist[i] + 1;
      queue.push(j);
    }
  }
  return dist;
}

/** How long until every platform and pestle is back where it started (16 s if they never line up). */
export function cyclePeriod(level) {
  const cycles = [
    ...level.movers.map((m) => 2 * ((m.max - m.min) / m.speed + MOVER.pause)),
    ...level.crushers.map(() => PESTLE.cycle),
  ].filter((c) => c > 0);
  if (!cycles.length) return 16;
  const longest = Math.max(...cycles);
  for (let k = 1; k <= 8; k++) {
    const T = longest * k;
    if (cycles.every((c) => Math.abs(T / c - Math.round(T / c)) < 0.01)) return T;
  }
  return 16;
}

class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(n) {
    const a = this.a;
    a.push(n);
    let i = a.length - 1;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (a[j].f <= a[i].f) break;
      [a[i], a[j]] = [a[j], a[i]];
      i = j;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Searches for inputs that reach the exit (goal "exit") or pick up the secret (goal "secret").
 * Returns { ok, moves, time, expanded, best } where `moves` are indexes into ACTIONS, each held
 * for `frames` steps, and `best` is the closest the search got (for debugging a level).
 */
export function solve(level, { goal = "exit", budget = 120000, frames = 8, weight = 2.5 } = {}) {
  const target = goal === "exit" ? level.exits[0] : level.secret;
  const tc = goal === "exit" ? target.c : target.c;
  const tr = goal === "exit" ? target.r : target.r;
  const dist = distanceField(level, tc, tr);
  const h = (run) => {
    const c = Math.min(level.W - 1, Math.max(0, Math.floor(run.p.x / T)));
    const r = Math.min(level.H - 1, Math.max(0, Math.floor(run.p.y / T)));
    const d = dist[r * level.W + c];
    return (d === Infinity ? 999 : d) * T / 200;
  };
  const done = (run) => (goal === "exit" ? run.finished : run.secret);
  // On a chase only the gap to the front matters (capped: far ahead is all the same);
  // with moving things, the phase of their cycle.
  const ch = level.chase;
  const gap = ch ? (ch.axis === "x" ? (run) => run.p.x - run.front : (run) => run.front - run.p.y) : null;
  const period = cyclePeriod(level);
  const timeKey = ch
    ? (run) => Math.min(12, Math.floor(gap(run) / 48))
    : level.dynamic ? (run) => Math.floor((run.t % period) * 6) : () => 0;
  const key = (run) => {
    const p = run.p;
    return `${Math.round(p.x / 5)},${Math.round(p.y / 5)},${Math.round(p.vx / 50)},${Math.round(p.vy / 70)},${p.form},${p.grounded ? 1 : 0}${p.jumpHeld ? 1 : 0}${p.cling},${run.broken.size},${timeKey(run)}`;
  };

  const start = createRun(level);
  const heap = new Heap();
  const seen = new Set([key(start)]);
  heap.push({ run: start, parent: null, move: -1, f: h(start) });
  let expanded = 0;
  let best = { h: Infinity, x: start.p.x, y: start.p.y };
  while (heap.size && expanded < budget) {
    const node = heap.pop();
    expanded++;
    for (let a = 0; a < ACTIONS.length; a++) {
      const run = cloneRun(node.run);
      let dead = false;
      for (let f = 0; f < frames * SPAN[a]; f++) {
        step(run, ACTIONS[a]);
        if (!run.p.alive) { dead = true; break; }
        if (done(run)) break;
      }
      if (dead) continue;
      const child = { run, parent: node, move: a, f: 0 };
      if (done(run)) {
        const moves = [];
        for (let n = child; n.parent; n = n.parent) moves.push(n.move);
        moves.reverse();
        return { ok: true, moves, time: run.t, expanded, best };
      }
      const k = key(run);
      if (seen.has(k)) continue;
      seen.add(k);
      const hh = h(run);
      if (hh < best.h) best = { h: hh, x: Math.round(run.p.x), y: Math.round(run.p.y), c: Math.floor(run.p.x / T), r: Math.floor(run.p.y / T) };
      child.f = run.t + weight * hh;
      heap.push(child);
    }
  }
  return { ok: false, moves: [], time: Infinity, expanded, best };
}

/** Plays a solution back from the start and returns the finished run. */
export function replay(level, moves, frames = 8) {
  const run = createRun(level);
  for (const a of moves) {
    for (let f = 0; f < frames * SPAN[a]; f++) {
      step(run, ACTIONS[a]);
      if (run.finished) return run;
    }
  }
  return run;
}
