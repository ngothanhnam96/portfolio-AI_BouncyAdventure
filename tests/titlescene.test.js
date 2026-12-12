import test from "node:test";
import assert from "node:assert/strict";
import { THEMES } from "../src/ui/scenery.js";
import { drawTitleScene } from "../src/ui/titlescene.js";

/** A canvas context that accepts any call and counts the fills, so drawing can run without a DOM. */
function fakeCtx() {
  const stats = { fills: 0 };
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key === "stats") return stats;
      if (key === "createLinearGradient" || key === "createRadialGradient") return () => gradient;
      if (key === "fill" || key === "fillRect") return () => { stats.fills++; };
      if (key in target) return target[key];
      return () => {};
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  return ctx;
}

test("every world's scene draws, with and without the vignette", () => {
  for (const theme of Object.keys(THEMES)) {
    for (const vignette of [true, false]) {
      const ctx = fakeCtx();
      drawTitleScene(ctx, 800, 600, 3.2, { theme, vignette });
      assert.ok(ctx.stats.fills > 50, `${theme} should paint sky, hills and ground`);
    }
  }
});

test("a postcard-sized canvas with a tall logical view still draws", () => {
  const ctx = fakeCtx();
  drawTitleScene(ctx, 310, 104, 1.6, { theme: "trung", logicalH: 360, vignette: false });
  assert.ok(ctx.stats.fills > 50);
});

test("an unknown theme is a loud failure, not a blank screen", () => {
  assert.throws(() => drawTitleScene(fakeCtx(), 100, 100, 0, { theme: "nope" }));
});
