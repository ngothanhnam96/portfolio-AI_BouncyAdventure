import test from "node:test";
import assert from "node:assert/strict";
import { TILE as T } from "../src/core/tiles.js";
import { groundBelow } from "../src/ui/render.js";
import { play, runOn } from "./support/make.js";

const MAP = `
  ..........
  ..........
  ..........
  ....P.....
  ##########
  ##########
`;

test("the contact shadow finds the floor under a hero that is standing", () => {
  const run = runOn(MAP);
  play(run, "", 60);
  assert.equal(groundBelow(run), 4 * T);
});

test("it finds nothing over a pit, or when the floor is out of reach", () => {
  const pit = runOn(`
    ..........
    ....P.....
    ..........
    ..........
    ..........
    ..........
    ....#.....
  `);
  assert.equal(groundBelow(pit, 40), null);
});

test("a broken tile no longer counts as floor", () => {
  const run = runOn(MAP);
  play(run, "", 60);
  const L = run.level;
  run.broken.add(4 * L.W + Math.floor(run.p.x / T));
  assert.equal(groundBelow(run), 5 * T);
});
