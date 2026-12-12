import test from "node:test";
import assert from "node:assert/strict";
import { confettiHtml, confettiPieces } from "../src/ui/confetti.js";

test("confetti is deterministic per seed and stays on the card", () => {
  assert.deepEqual(confettiPieces(3), confettiPieces(3));
  assert.notDeepEqual(confettiPieces(3), confettiPieces(4));
  const pieces = confettiPieces(7, 40);
  assert.equal(pieces.length, 40);
  for (const p of pieces) {
    assert.ok(p.x >= 0 && p.x <= 100 && p.fall > 1 && p.delay >= 0 && p.delay < 1 && p.w > 0 && p.h > 0);
    assert.match(p.color, /^#[0-9a-f]{6}$/);
  }
});

test("the markup has one scrap per piece and no bad values", () => {
  const html = confettiHtml(2, 12);
  assert.equal((html.match(/<i /g) || []).length, 12);
  assert.ok(!/NaN|undefined/.test(html));
  assert.match(html, /^<div class="confetti" aria-hidden="true">.*<\/div>$/);
});
