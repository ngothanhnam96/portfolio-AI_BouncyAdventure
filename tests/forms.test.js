import test from "node:test";
import assert from "node:assert/strict";
import { FORMS, PAD, R, TILE as T } from "../src/core/tiles.js";
import { play, runOn } from "./support/make.js";

const POND = `
  ............
  .P..........
  ############
  #~~~~~~~~~~#
  #~~~~~~~~~~#
  #~~~~~~~~~~#
  #~~~~~~~~~~#
  ############
`;

function inPond(form) {
  const run = runOn(POND);
  run.p.form = form;
  run.p.x = 6 * T;
  run.p.y = 4.5 * T; // dropped mid-pond
  play(run, "", 300);
  return run;
}

test("in water: Bưởi floats at the surface, Bưởi Đá sinks to the bottom, Bưởi Bóng rides high", () => {
  const surface = 3 * T;
  const normal = inPond("normal");
  assert.ok(Math.abs(normal.p.y - surface) < 14, `normal floats near the surface (y=${normal.p.y.toFixed(1)})`);
  const stone = inPond("stone");
  assert.equal(stone.p.y + R, 7 * T, "stone rests on the pond floor");
  assert.equal(stone.p.grounded, true);
  const balloon = inPond("balloon");
  assert.ok(balloon.p.y < normal.p.y + 2, "balloon floats at least as high as normal");
});

test("Bưởi Bóng falls slowly, Bưởi Đá falls fast", () => {
  const SKY = `
    ...
    .P.
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ###
  `;
  const fallSpeed = (form) => {
    const run = runOn(SKY);
    run.p.form = form;
    play(run, "", 40);
    return run.p.vy;
  };
  assert.ok(fallSpeed("balloon") <= FORMS.balloon.maxFall + 1e-9);
  assert.ok(fallSpeed("stone") > fallSpeed("normal"));
  assert.ok(fallSpeed("normal") > 3 * fallSpeed("balloon"));
});

test("wind: pushes Bưởi Bóng hardest, Bưởi less, and Bưởi Đá not at all", () => {
  const GALE = `
    ......................
    .P.RRRRRRRRRRRRRRRRRR.
    ######################
  `;
  const pushed = (form) => {
    const run = runOn(GALE);
    run.p.form = form;
    run.p.x = 4 * T; // already in the wind
    play(run, "", 60);
    return run.p.x;
  };
  assert.ok(pushed("balloon") > pushed("normal") + 20);
  assert.ok(pushed("normal") > pushed("stone") + 10);
  const HEADWIND = `
    ......................
    .P..LLLLLLLLLLLLLLLL..
    ######################
  `;
  const progress = (form) => {
    const run = runOn(HEADWIND);
    run.p.form = form;
    play(run, "R", 360);
    return run.p.x;
  };
  assert.ok(progress("stone") > 15 * T, "stone walks through a headwind");
  assert.ok(progress("normal") < 8 * T, "normal is held back");
});

test("Bưởi Xôi climbs a wall by holding toward it and hops onto the top", () => {
  const WALL = `
    .........
    .....####
    .....####
    .....####
    .....####
    .P...####
    #########
  `;
  const run = runOn(WALL);
  run.p.form = "sticky";
  const ev = play(run, "R", 600);
  assert.ok(ev.some((e) => e.type === "cling"), "clung to the wall");
  assert.equal(run.p.y + R, 1 * T, "standing on top of the wall");
  const plain = runOn(WALL);
  play(plain, "R", 600);
  assert.equal(plain.p.y + R, 6 * T, "plain Bưởi cannot climb it");
});

test("Bưởi Đá smashes cracked blocks by landing on them; Bưởi only stands on them", () => {
  const CRACK = `
    .....
    .P...
    XXXXX
    .....
    .....
    #####
  `;
  const stone = runOn(CRACK);
  stone.p.form = "stone";
  play(stone, "", 10);
  const ev = play(stone, "J", 60);
  play(stone, "", 60);
  assert.ok(ev.some((e) => e.type === "break"));
  assert.ok(stone.broken.size >= 1);
  assert.equal(stone.p.y + R, 5 * T, "fell through to the floor below");
  const normal = runOn(CRACK);
  play(normal, "J", 60);
  play(normal, "", 120);
  assert.equal(normal.broken.size, 0);
  assert.equal(normal.p.y + R, 2 * T);
});

test("pickups change form, and the well washes back to normal", () => {
  const ROW = `
    ...........
    .P.1..2..3..0.
    ##############
  `;
  const run = runOn(ROW);
  const forms = [];
  play(run, "R", 400, (r) => { if (forms.at(-1) !== r.p.form) forms.push(r.p.form); });
  assert.deepEqual(forms, ["normal", "stone", "balloon", "sticky", "normal"]);
});

test("a drum launches each form, the heaviest least", () => {
  const DRUM = `
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    ...
    .P.
    #B#
  `;
  for (const form of ["normal", "stone", "balloon"]) {
    const run = runOn(DRUM);
    run.p.form = form;
    const ev = [];
    let top = run.p.y;
    for (let i = 0; i < 120; i++) ev.push(...play(run, "", 1, (r) => { top = Math.min(top, r.p.y); }));
    assert.ok(ev.some((e) => e.type === "pad"), `${form} launched`);
    const expected = (PAD * FORMS[form].pad) ** 2 / (2 * FORMS[form].gravity);
    assert.ok(Math.abs(run.level.spawn.y - top - expected) < 25, `${form}: rose ${(run.level.spawn.y - top).toFixed(0)} px, expected ~${expected.toFixed(0)}`);
  }
});

test("conveyors carry whatever stands on them", () => {
  const BELT = `
    ..........
    ..P.......
    ##>>>>>>##
  `;
  const run = runOn(BELT);
  play(run, "", 120);
  assert.ok(run.p.x > 4 * T, "carried to the right");
});
