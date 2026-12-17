import test from "node:test";
import assert from "node:assert/strict";
import { cloneRun, createRun, step } from "../src/core/game.js";
import { LEVELS } from "../src/core/levels/index.js";
import { hash, rng } from "../src/core/rng.js";
import { buildScenery } from "../src/ui/scenery.js";

function mash(level, seed, steps = 2400) {
  const r = rng(seed);
  const run = createRun(level);
  let input = {};
  for (let i = 0; i < steps; i++) {
    if (i % 20 === 0) input = { left: r() < 0.25, right: r() < 0.7, jump: r() < 0.4, down: r() < 0.05 };
    step(run, input);
  }
  return run;
}

test("the same inputs always give the same run, on every level", () => {
  for (const l of LEVELS) {
    const a = mash(l, 7);
    const b = mash(l, 7);
    assert.deepEqual({ ...a.p }, { ...b.p }, `${l.id}: hero differs`);
    assert.equal(a.t, b.t);
    assert.equal(a.deaths, b.deaths);
    assert.deepEqual(a.seeds, b.seeds);
    assert.deepEqual([...a.broken], [...b.broken]);
  }
});

test("a cloned run is independent of the original", () => {
  const run = mash(LEVELS[6], 3, 600);
  const copy = cloneRun(run);
  step(copy, { right: true, jump: true });
  copy.seeds[0] = !copy.seeds[0];
  copy.broken.add(-1);
  assert.notDeepEqual(copy.p, run.p);
  assert.notEqual(copy.seeds[0], run.seeds[0]);
  assert.equal(run.broken.has(-1), false);
});

test("seeded random numbers and scenery repeat exactly", () => {
  const a = rng(42);
  const b = rng(42);
  const seq = Array.from({ length: 10 }, () => a());
  assert.deepEqual(seq, Array.from({ length: 10 }, () => b()));
  assert.ok(seq.every((x) => x >= 0 && x < 1));
  assert.notDeepEqual(seq, Array.from({ length: 10 }, rng(43)));
  assert.equal(hash("w1-1"), hash("w1-1"));
  assert.notEqual(hash("w1-1"), hash("w1-2"));
  for (const theme of ["sapa", "trung", "tay"]) {
    assert.deepEqual(buildScenery(theme, "w1-1"), buildScenery(theme, "w1-1"));
    assert.notDeepEqual(buildScenery(theme, "w1-1"), buildScenery(theme, "w2-1"));
  }
});
