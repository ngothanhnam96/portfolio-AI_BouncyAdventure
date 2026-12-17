import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRun, step } from "../src/core/game.js";
import { mapLines } from "../src/core/level.js";
import { LEVELS, WORLDS, levelById } from "../src/core/levels/index.js";
import { LEGEND, PICKUPS, R, SOLID, TILE as T } from "../src/core/tiles.js";
import { ACTIONS, SPAN, solve } from "./support/solver.js";

const SOLUTIONS = JSON.parse(readFileSync(new URL("./fixtures/solutions.json", import.meta.url), "utf8"));

test("three worlds of five levels, the last of each a chase, ids unique and in order", () => {
  assert.equal(WORLDS.length, 3);
  assert.deepEqual(WORLDS.map((w) => w.levels.length), [5, 5, 5]);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
  for (const w of WORLDS) {
    w.levels.forEach((l, i) => assert.equal(l.id, `${w.id}-${i + 1}`));
    assert.ok(w.levels.at(-1).chase, `${w.id}: last level is a chase`);
    assert.ok(w.levels.slice(0, -1).every((l) => !l.chase), `${w.id}: only the last level is a chase`);
  }
  assert.deepEqual(LEVELS.map((l) => l.chase?.axis ?? "-").filter((a) => a !== "-"), ["x", "y", "x"], "two runs and one climb");
});

test("every map uses only legend characters, with one start, one secret and an exit", () => {
  for (const w of WORLDS) {
    for (const def of w.levels) {
      const text = mapLines(def.map).join("");
      for (const ch of text) assert.ok(ch in LEGEND, `${def.id}: unknown "${ch}"`);
      assert.equal([...text].filter((c) => c === "P").length, 1, `${def.id}: one start`);
      assert.equal([...text].filter((c) => c === "S").length, 1, `${def.id}: one secret`);
      assert.ok(text.includes("E"), `${def.id}: an exit`);
      assert.ok(def.name && def.hint && def.par > 0, `${def.id}: name, hint and par`);
    }
  }
});

test("every level has seeds, a checkpoint or is short, and nothing sits inside rock", () => {
  for (const l of LEVELS) {
    assert.ok(l.seeds.length >= 5, `${l.id}: ${l.seeds.length} seeds`);
    const inRock = (x, y) => SOLID.has(l.grid[Math.floor(y / T) * l.W + Math.floor(x / T)]);
    for (const s of [...l.seeds, l.secret, ...l.pickups, ...l.checkpoints]) assert.ok(!inRock(s.x, s.y), `${l.id}: something at ${s.x},${s.y} is in rock`);
    assert.ok(!inRock(l.spawn.x, l.spawn.y), `${l.id}: start in rock`);
    const below = l.grid[(Math.floor((l.spawn.y + R) / T)) * l.W + Math.floor(l.spawn.x / T)];
    assert.ok(SOLID.has(below) || below === "=", `${l.id}: the start stands on something`);
  }
});

test("each world teaches its forms: Sa Pa the balloon, Miền Trung the pebble, Miền Tây sticky rice", () => {
  const forms = (w) => new Set(LEVELS.filter((l) => l.world === w).flatMap((l) => l.pickups.map((p) => p.form)));
  assert.ok(forms("w1").has("balloon"));
  assert.ok(forms("w2").has("stone"));
  assert.ok(forms("w3").has("sticky"));
  assert.deepEqual(new Set(Object.values(PICKUPS)), new Set(["normal", "stone", "balloon", "sticky"]));
});

function replay(level, route) {
  const run = createRun(level);
  for (const ch of route.moves) {
    const a = Number(ch);
    for (let f = 0; f < route.frames * SPAN[a]; f++) step(run, ACTIONS[a]);
  }
  return run;
}

test("every level can be finished: the saved bot route reaches the gate (npm run solve to refresh)", () => {
  for (const l of LEVELS) {
    const route = SOLUTIONS[l.id]?.exit;
    assert.ok(route, `${l.id}: no saved route`);
    const run = replay(l, route);
    assert.equal(run.finished, true, `${l.id}: the saved route no longer reaches the gate`);
    assert.equal(run.deaths, 0, `${l.id}: the route never dies`);
    assert.ok(l.par >= run.t + 5, `${l.id}: par ${l.par}s leaves room over the bot's ${run.t.toFixed(1)}s`);
  }
});

test("every secret can be reached: the saved bot route picks up the tò he", () => {
  for (const l of LEVELS) {
    const route = SOLUTIONS[l.id]?.secret;
    assert.ok(route, `${l.id}: no saved route to the secret`);
    const run = replay(l, route);
    assert.equal(run.secret, true, `${l.id}: the saved route no longer reaches the secret`);
  }
});

test("the search bot itself finds the way through the first level", () => {
  const r = solve(levelById("w1-1"), { goal: "exit", frames: 16, budget: 20000 });
  assert.equal(r.ok, true);
  const run = replay(levelById("w1-1"), { frames: 16, moves: r.moves.join("") });
  assert.equal(run.finished, true, "the found route replays to the gate");
});
