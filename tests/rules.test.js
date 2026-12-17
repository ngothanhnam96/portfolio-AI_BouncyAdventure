import test from "node:test";
import assert from "node:assert/strict";
import { createRun } from "../src/core/game.js";
import { LEVELS } from "../src/core/levels/index.js";
import { cleanProgress, emptyProgress, isUnlocked, recordResult, titleFor, totals } from "../src/core/progress.js";
import { summarize } from "../src/core/rules.js";

const L = LEVELS[0];

function finishedRun({ time, seeds = 0, secret = false, deaths = 0 }) {
  const run = createRun(L);
  run.finished = true;
  run.t = time;
  run.seedCount = seeds;
  run.secret = secret;
  run.deaths = deaths;
  return run;
}

test("stars: one for the gate, one for par time, one for every seed", () => {
  const all = L.seeds.length;
  assert.equal(summarize(finishedRun({ time: L.par + 1 })).stars, 1);
  assert.equal(summarize(finishedRun({ time: L.par })).stars, 2, "exactly par counts");
  assert.equal(summarize(finishedRun({ time: L.par + 1, seeds: all })).stars, 2);
  assert.equal(summarize(finishedRun({ time: 1, seeds: all })).stars, 3);
  assert.equal(summarize(finishedRun({ time: 1, seeds: all - 1 })).stars, 2);
  const unfinished = createRun(L);
  unfinished.t = 1;
  assert.equal(summarize(unfinished).stars, 0);
  assert.equal(summarize(finishedRun({ time: 1, secret: true })).secret, true, "the secret is reported but costs no star");
});

test("results: best time and stars only improve, nothing is mutated, the next level unlocks", () => {
  const p0 = emptyProgress();
  const frozen = JSON.stringify(p0);
  assert.equal(isUnlocked(p0, 0), true);
  assert.equal(isUnlocked(p0, 1), false);
  const a = recordResult(p0, summarize(finishedRun({ time: 30, seeds: 3 })));
  assert.equal(JSON.stringify(p0), frozen, "old progress untouched");
  assert.equal(a.firstClear, true);
  assert.equal(a.unlocked, LEVELS[1].id);
  assert.equal(isUnlocked(a.progress, 1), true);
  const b = recordResult(a.progress, summarize(finishedRun({ time: 50, seeds: 1, secret: true })));
  const r = b.progress.levels[L.id];
  assert.equal(r.best, 30, "slower run keeps the best time");
  assert.equal(r.seeds, 3, "most seeds kept");
  assert.equal(r.secret, true, "the secret is remembered");
  assert.equal(b.newBest, false);
  assert.equal(b.newSecret, true);
  assert.equal(b.unlocked, null, "already open");
  const c = recordResult(b.progress, summarize(finishedRun({ time: 10, seeds: L.seeds.length })));
  assert.equal(c.progress.levels[L.id].stars, 3);
  assert.equal(c.newBest, true);
  const lost = recordResult(c.progress, summarize(createRun(L)));
  assert.equal(lost.progress, c.progress, "an unfinished run changes nothing");
});

test("unlocks go strictly in order across worlds", () => {
  let p = emptyProgress();
  for (let i = 0; i < LEVELS.length; i++) {
    assert.equal(isUnlocked(p, i), true, `level ${i} open`);
    if (i + 1 < LEVELS.length) assert.equal(isUnlocked(p, i + 1), false, `level ${i + 1} still locked`);
    p = recordResult(p, { ...summarize(finishedRun({ time: 99 })), id: LEVELS[i].id }).progress;
  }
  const t = totals(p);
  assert.equal(t.cleared, LEVELS.length);
  assert.equal(t.stars, LEVELS.length);
});

test("saved progress survives a round trip and junk is cleaned", () => {
  const p = recordResult(emptyProgress(), summarize(finishedRun({ time: 20, seeds: 2, secret: true }))).progress;
  p.name = "Bé Na";
  p.settings = { sound: false, shake: false, touch: "on" };
  assert.deepEqual(cleanProgress(JSON.parse(JSON.stringify(p))), p);
  for (const junk of [null, 42, "x", [], { levels: { "w1-1": { done: true, stars: 99, best: -5, seeds: 1e9 } }, settings: { touch: "maybe", sound: "yes" }, name: "  a\u0000b   c  " }]) {
    const c = cleanProgress(junk);
    assert.ok(c.settings && typeof c.settings.sound === "boolean");
    for (const r of Object.values(c.levels)) {
      assert.ok(r.stars >= 1 && r.stars <= 3);
      assert.ok(r.best === null || r.best >= 0);
    }
  }
  const c = cleanProgress({ levels: { "w1-1": { done: true, stars: 99, best: -5, seeds: 1e9 }, nope: { done: true } }, name: "  a\u0000b   c  " });
  assert.equal(c.levels["w1-1"].stars, 1);
  assert.equal(c.levels["w1-1"].best, null);
  assert.equal(c.levels["w1-1"].seeds, 0);
  assert.equal(c.levels.nope, undefined);
  assert.equal(c.name, "ab c");
});

test("titles rise with stars", () => {
  let p = emptyProgress();
  const first = titleFor(p);
  for (const l of LEVELS) p = { ...p, levels: { ...p.levels, [l.id]: { done: true, stars: 3, best: 1, seeds: 0, secret: false } } };
  assert.notEqual(titleFor(p), first);
  assert.equal(totals(p).stars, totals(p).maxStars);
});
