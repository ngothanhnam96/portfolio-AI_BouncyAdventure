import test from "node:test";
import assert from "node:assert/strict";
import { R, TILE as T, FORMS, COYOTE, BUFFER, DT } from "../src/core/tiles.js";
import { play, runOn } from "./support/make.js";

const FLAT = `
  ..........
  ..........
  ..........
  ..........
  ....P.....
  ##########
  ##########
`;

test("standing still on the ground stays put and grounded", () => {
  const run = runOn(FLAT);
  const y = run.p.y;
  play(run, "", 240);
  assert.equal(run.p.grounded, true);
  assert.ok(Math.abs(run.p.y - y) < 0.01);
  assert.equal(run.p.y + R, 5 * T, "rests exactly on the floor");
});

test("a full jump rises about 3.3 tiles and a tap jump much less", () => {
  for (const [frames, lo, hi] of [[90, 100, 110], [4, 15, 45]]) {
    const run = runOn(FLAT);
    play(run, "", 10);
    const y0 = run.p.y;
    let top = y0;
    play(run, "J", frames, (r) => { top = Math.min(top, r.p.y); });
    play(run, "", 120, (r) => { top = Math.min(top, r.p.y); });
    const h = y0 - top;
    assert.ok(h >= lo && h <= hi, `held ${frames} steps: rose ${h.toFixed(1)} px`);
  }
  const ideal = FORMS.normal.jump ** 2 / (2 * FORMS.normal.gravity);
  assert.ok(ideal > 3 * T && ideal < 3.5 * T, "the design height is between 3 and 3.5 tiles");
});

test("top running speed is capped on flat ground", () => {
  const run = runOn(FLAT.replace(/\.\.\.\.\.\.\.\.\.\./g, ".".repeat(60)).replace(/##########/g, "#".repeat(60)));
  let fastest = 0;
  play(run, "R", 600, (r) => { fastest = Math.max(fastest, Math.abs(r.p.vx)); });
  assert.ok(fastest <= FORMS.normal.run + 1e-9, `reached ${fastest}`);
  assert.ok(fastest > FORMS.normal.run - 1);
});

const LEDGE = `
  ..............
  ..............
  .P............
  ######........
  ######........
  ######........
  ######........
  ######...#####
`;

function walkOffLedge() {
  const run = runOn(LEDGE);
  // roll right until the hero has left the ledge
  for (let i = 0; i < 400 && (run.p.x < 6 * T || run.p.grounded); i++) play(run, "R", 1);
  return run;
}

test("coyote time: a jump just after leaving the ledge still works, a late one does not", () => {
  const early = walkOffLedge();
  play(early, "R", Math.floor((COYOTE * 0.6) / DT));
  const ev = play(early, "RJ", 2);
  assert.ok(ev.some((e) => e.type === "jump"), "jumped within coyote time");

  const late = walkOffLedge();
  play(late, "R", Math.ceil((COYOTE * 1.6) / DT));
  const ev2 = play(late, "RJ", 2);
  assert.ok(!ev2.some((e) => e.type === "jump"), "no jump once coyote time is over");
});

test("jump buffering: pressing jump just before landing jumps on landing", () => {
  const DROP = `
    ....
    .P..
    ....
    ....
    ....
    ....
    ####
  `;
  const timing = (before) => {
    const run = runOn(DROP);
    // how many steps until the hero first touches the ground?
    const probe = runOn(DROP);
    let n = 0;
    while (n < 500 && !play(probe, "", 1).some((e) => e.type === "land" || e.type === "bounce")) n++;
    play(run, "", n - Math.round(before / DT));
    const ev = play(run, "J", Math.round(before / DT) + 3);
    return ev.some((e) => e.type === "jump");
  };
  assert.equal(timing(BUFFER * 0.6), true, "buffered press jumps");
  assert.equal(timing(BUFFER * 2), false, "too early does not");
});

test("no tunnelling: at the fastest fall and run the hero never passes a one-tile floor or wall", () => {
  const PIT = `
    .P..........
    ............
    ............
    ............
    ............
    ............
    ............
    ............
    ............
    ............
    ............
    ............
    ............
    ............
    ############
  `;
  const run = runOn(PIT);
  run.p.vy = 5000; // far faster than anything in the game
  play(run, "", 1);
  assert.ok(run.p.y + R <= 14 * T + 1e-6, "stopped on the floor tile");
  for (const form of Object.keys(FORMS)) {
    const fall = runOn(PIT);
    fall.p.form = form;
    let deepest = 0;
    play(fall, "", 400, (r) => { deepest = Math.max(deepest, r.p.y + R); });
    assert.ok(deepest <= 14 * T + 1e-6, `${form}: sank to ${deepest}`);
    // the most a step can move is under the box half-size
    assert.ok(Math.max(FORMS[form].maxFall, 1060) * DT < R, `${form}: per-step move under ${R} px`);
  }
  const WALL = `
    ..........
    .P......#.
    ##########
  `;
  const r2 = runOn(WALL);
  r2.p.vx = 4000;
  play(r2, "R", 200);
  assert.ok(r2.p.x + R <= 8 * T + 1e-6, `stopped at the wall, x=${r2.p.x}`);
});

test("slopes: rolling up gains height, and a resting ball rolls down", () => {
  const HILL = `
    ..............
    ..............
    ..............
    ......../#####
    ......./######
    ..P.../#######
    ##############
  `;
  const run = runOn(HILL);
  const y0 = run.p.y;
  play(run, "R", 300);
  assert.ok(run.p.y < y0 - 2.5 * T, `climbed to y=${run.p.y}`);
  assert.ok(run.p.x > 9 * T, "reached the top");
  // drop it on the slope and let go: gravity rolls it back down
  const r2 = runOn(HILL);
  r2.p.x = 7.5 * T;
  r2.p.y = 3 * T;
  play(r2, "", 30);
  const x1 = r2.p.x;
  play(r2, "", 120);
  assert.ok(r2.p.x < x1 - 8, "rolled downhill on its own");
});

test("one-way ledges: jump up through, land on top, hold down to drop", () => {
  const ONE = `
    ......
    ......
    ......
    ======
    ......
    .P....
    ######
  `;
  const run = runOn(ONE);
  play(run, "J", 30);
  play(run, "", 120);
  assert.equal(run.p.y + R, 3 * T, "standing on the ledge");
  play(run, "D", 60);
  assert.equal(run.p.y + R, 6 * T, "dropped back to the floor");
});
