import test from "node:test";
import assert from "node:assert/strict";
import { THEMES, buildScenery, mix } from "../src/ui/scenery.js";

test("mix blends two hex colours and keeps the ends exact", () => {
  assert.equal(mix("#000000", "#ffffff", 0), "rgb(0,0,0)");
  assert.equal(mix("#000000", "#ffffff", 1), "rgb(255,255,255)");
  assert.equal(mix("#102030", "#305070", 0.5), "rgb(32,56,80)");
});

test("every theme has the colours the backdrop needs", () => {
  for (const [name, T] of Object.entries(THEMES)) {
    for (const key of ["sky", "far", "mid", "near", "mist", "sun"]) assert.ok(T[key], `${name}.${key}`);
    assert.match(T.far, /^#[0-9a-f]{6}$/i, `${name}.far must be a hex colour for mix()`);
    assert.match(T.mid, /^#[0-9a-f]{6}$/i);
    assert.match(T.sky[0], /^#[0-9a-f]{6}$/i);
  }
  assert.equal(THEMES.sapa.paddy.length, 2);
});

test("the same level always gets the same skyline", () => {
  assert.deepEqual(buildScenery("sapa", "w1-1"), buildScenery("sapa", "w1-1"));
  assert.notDeepEqual(buildScenery("sapa", "w1-1").far.ridge, buildScenery("sapa", "w1-2").far.ridge);
});
