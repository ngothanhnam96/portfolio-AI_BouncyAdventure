// The title screen's backdrop: the game's own Sa Pa world, scrolling slowly behind the card.
// It reuses the in-game backdrop and ground so the two never drift apart.

import { TILE } from "../core/tiles.js";
import { drawEarth } from "./render.js";
import { THEMES, buildScenery, drawBackground } from "./scenery.js";

const SCENERY = new Map();
const sceneryFor = (theme) => {
  if (!SCENERY.has(theme)) SCENERY.set(theme, buildScenery(theme, "title"));
  return SCENERY.get(theme);
};

/**
 * Everything the scene draws is a pure function of the time `t` (seconds), the canvas size and
 * the theme. `logicalH` is how many world pixels tall the canvas shows; small canvases (the
 * map's postcards) pass a larger number so the whole landscape fits.
 */
export function drawTitleScene(ctx, w, h, t, { theme = "sapa", logicalH = 0, vignette = true } = {}) {
  const s = logicalH ? h / logicalH : Math.max(1, h / 360);
  const vw = w / s;
  const vh = h / s;
  const T_ = THEMES[theme];
  const camX = t * 36;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  drawBackground(ctx, theme, sceneryFor(theme), camX, 0, vw, vh, t);

  const gr = Math.round((vh * 0.66) / TILE);
  const at = (c, r) => (r >= gr ? "#" : ".");
  const solid = (ch) => ch === "#";
  const c0 = Math.floor(camX / TILE) - 1;
  const c1 = Math.floor((camX + vw) / TILE) + 1;
  ctx.save();
  ctx.translate(-camX, 0);
  for (let r = gr; r <= Math.ceil(vh / TILE); r++) {
    for (let c = c0; c <= c1; c++) drawEarth(ctx, at, solid, c, r, c * TILE, r * TILE, T_);
  }
  ctx.restore();

  if (!vignette) return;
  // A soft vignette so the card always has a calm edge to sit on.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, "rgba(8,14,10,0)");
  v.addColorStop(1, "rgba(8,14,10,0.5)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

let raf = 0;
let sizing = false;

/** Runs the scene on `canvas` until `isShown()` turns false; one still frame under reduced motion.
 *  Safe to call every time the title is shown: only one loop ever runs. */
export function startTitleScene(canvas, { isShown, reduced = false }) {
  const ctx = canvas.getContext("2d");
  const frame = (now) => {
    raf = 0;
    if (!isShown()) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTitleScene(ctx, w, h, reduced ? 2.2 : now / 1000);
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  if (!sizing) { sizing = true; window.addEventListener("resize", () => { if (isShown()) kick(); }); }
  kick();
}

/** Paints one still postcard of a world onto `canvas`: its sky, hills and ground. */
export function paintWorldArt(canvas, theme) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTitleScene(ctx, w, h, 1.6, { theme, logicalH: 360, vignette: false });
}
