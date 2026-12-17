import test from "node:test";
import assert from "node:assert/strict";
import { createRun, step } from "../src/core/game.js";
import { PESTLE, moverAt, pestleAt } from "../src/core/level.js";
import { R, TILE as T } from "../src/core/tiles.js";
import { level, play, runOn } from "./support/make.js";

test("spikes kill, and the hero comes back at the start", () => {
  const run = runOn(`
    ........
    .P..^^..
    ########
  `);
  const ev = play(run, "R", 120);
  assert.ok(ev.some((e) => e.type === "death" && e.why === "spikes"));
  assert.equal(run.deaths, 1);
  play(run, "", 120);
  assert.equal(run.p.alive, true);
  assert.equal(run.p.x, run.level.spawn.x, "back at the start");
});

test("falling out of the level kills", () => {
  const run = runOn(`
    .P...
    ##...
  `);
  const ev = play(run, "R", 300);
  assert.ok(ev.some((e) => e.type === "death" && e.why === "fall"));
});

test("checkpoints: respawn there, in the form you had when you touched it", () => {
  const run = runOn(`
    ..............
    .P.1..C...^^..
    ##############
  `);
  const ev = play(run, "R", 240);
  assert.ok(ev.some((e) => e.type === "checkpoint"));
  assert.ok(ev.some((e) => e.type === "death"));
  play(run, "", 120);
  assert.equal(run.p.x, run.level.checkpoints[0].x);
  assert.equal(run.p.form, "stone");
});

test("a pestle is harmless while up and deadly while down", () => {
  const L = level(`
    .PK..
    .....
    .....
    .....
    #####
  `);
  const k = L.crushers[0];
  assert.equal(k.top, T, "head starts under the beam");
  assert.equal(k.bottom + PESTLE.head, 4 * T, "head lands on the floor");
  const upAt = 0.5 - k.phase + PESTLE.cycle * 4; // during the wait
  const downAt = PESTLE.wait + PESTLE.drop + 0.2 - k.phase + PESTLE.cycle * 4;
  assert.equal(pestleAt(k, upAt), k.top);
  assert.equal(pestleAt(k, downAt), k.bottom);
  const under = (t) => {
    const run = createRun(L);
    run.t = t;
    run.p.x = 2 * T + T / 2;
    run.p.y = 4 * T - R;
    const ev = [];
    step(run, { left: false, right: false, jump: false, down: false }, ev);
    return ev.some((e) => e.type === "death" && e.why === "pestle");
  };
  assert.equal(under(upAt), false);
  assert.equal(under(downAt), true);
});

test("moving platforms carry the hero and wait at each end", () => {
  const L = level(`
    ..........
    .P........
    ##.M.....#
    ..........
  `);
  const m = L.movers[0];
  const a = moverAt(m, 0);
  const travel = (m.max - m.min) / m.speed;
  assert.equal(a.x, m.start);
  assert.equal(moverAt(m, travel - (m.start - m.min) / m.speed + 0.3).x, m.max, "waits at the far end");
  const run = createRun(L);
  run.p.x = a.x + 32;
  run.p.y = a.y - R - 2;
  play(run, "", 60);
  assert.equal(run.p.plat, 0, "standing on the platform");
  const x0 = run.p.x;
  play(run, "", 60);
  assert.ok(Math.abs(run.p.x - x0 - (moverAt(m, run.t).x - moverAt(m, run.t - 0.5).x)) < 1.5, "moved with it");
});

test("a chase front kills on contact and is pulled back after a respawn", () => {
  const L = level(`
    ..............................
    .P............................
    ##############################
  `, { chase: { axis: "x", speed: 300, start: -40 } });
  const run = createRun(L);
  const ev = play(run, "", 120);
  assert.ok(ev.some((e) => e.type === "death" && e.why === "chase"));
  play(run, "", 120);
  assert.ok(run.front <= run.cp.x - 300 + 300 * 1.3, "front pulled back behind the respawn point");
  assert.equal(run.p.alive, true);
});
