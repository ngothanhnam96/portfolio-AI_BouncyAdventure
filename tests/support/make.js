// Tiny test levels built from text, and helpers to run the hero with held inputs.

import { createRun, step } from "../../src/core/game.js";
import { parseLevel } from "../../src/core/level.js";
import { TILE } from "../../src/core/tiles.js";

export function level(map, extra = {}) {
  return { ...parseLevel({ id: "test", name: "Test", world: "w1", par: 30, map, ...extra }, { complete: false }), theme: "sapa" };
}

export function runOn(map, extra) {
  return createRun(level(map, extra));
}

export const hold = (keys = "") => ({
  left: keys.includes("L"), right: keys.includes("R"), jump: keys.includes("J"), down: keys.includes("D"),
});

/** Steps `n` times holding `keys`; returns every event. Calls `each(run)` after every step. */
export function play(run, keys, n, each) {
  const all = [];
  const input = hold(keys);
  for (let i = 0; i < n; i++) {
    const ev = [];
    step(run, input, ev);
    all.push(...ev);
    each?.(run);
  }
  return all;
}

export const col = (x) => Math.floor(x / TILE);
export const row = (y) => Math.floor(y / TILE);
