import test from "node:test";
import assert from "node:assert/strict";
import { FLOATER_LIFE, floaterFor, floaterLook } from "../src/ui/floaters.js";

const run = { seedCount: 3, level: { seeds: [1, 2, 3, 4, 5] } };

test("a seed shows the running count and a form shows its name", () => {
  assert.equal(floaterFor({ type: "seed", x: 10, y: 50 }, run).text, "3/5");
  assert.equal(floaterFor({ type: "form", form: "stone", x: 0, y: 0 }, run).text, "Bưởi Đá");
  assert.equal(floaterFor({ type: "secret", x: 0, y: 0 }, run).text, "Tò he bí mật!");
  assert.equal(floaterFor({ type: "checkpoint", x: 0, y: 0 }, run).text, "Điểm hồi sinh");
});

test("everything else stays quiet, and floaters start above the spot", () => {
  assert.equal(floaterFor({ type: "jump" }, run), null);
  assert.equal(floaterFor({ type: "land" }, run), null);
  assert.ok(floaterFor({ type: "seed", x: 10, y: 50 }, run).y < 50);
});

test("a floater pops in, rises, fades and ends", () => {
  assert.ok(floaterLook(0.14).scale > 1.1);
  assert.equal(floaterLook(0.5).scale, 1);
  assert.ok(floaterLook(0.6).rise < floaterLook(0.1).rise);
  assert.ok(floaterLook(FLOATER_LIFE - 0.05).alpha < 0.3);
  assert.equal(floaterLook(FLOATER_LIFE), null);
  assert.equal(floaterLook(-0.1), null);
});
