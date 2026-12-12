// Draws a run on a canvas: background, tiles, things, the hero, particles. Also owns the
// camera (look-ahead, smoothing, shake) and the squash-and-stretch, which are only for show.

import { floaterFor, floaterLook } from "./floaters.js";
import { MOVER, PESTLE, moverAt, pestleAt } from "../core/level.js";
import { hash, rng } from "../core/rng.js";
import { R, SOLID, TILE as T } from "../core/tiles.js";
import { THEMES, buildScenery, drawBackground, mix } from "./scenery.js";

const TAU = Math.PI * 2;

export function createView(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx.roundRect) ctx.roundRect = function roundRect(x, y, w, h) { this.rect(x, y, w, h); };
  return {
    canvas,
    ctx,
    level: null,
    scenery: null,
    cam: { x: 0, y: 0, shake: 0 },
    scale: 1,
    vw: 640,
    vh: 360,
    squash: 0, // >0 flattened by a landing, springs back
    particles: [],
    random: rng(7),
    flash: 0,
  };
}

/** Fit the canvas to its box. The view shows about 640 × 360 world px, more on tall screens. */
export function resize(view) {
  const c = view.canvas;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = c.clientWidth;
  const h = c.clientHeight;
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  view.dpr = dpr;
  view.scale = Math.max(0.5, Math.min(h / 360, w / 480), h / 560);
  view.vw = w / view.scale;
  view.vh = h / view.scale;
}

export function startLevel(view, run) {
  view.level = run.level;
  view.scenery = buildScenery(run.level.theme, run.level.id);
  view.particles = [];
  view.floaters = [];
  view.random = rng(hash(run.level.id));
  view.squash = 0;
  const p = run.p;
  view.cam.x = p.x - view.vw / 2;
  view.cam.y = p.y - view.vh * 0.6;
  view.cam.shake = 0;
}

// ----------------------------------------------------------------------------- effects

function burst(view, x, y, n, color, speed = 160, life = 0.6, gravity = 500, size = 3, glow = false) {
  const r = view.random;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU;
    const s = speed * (0.3 + r() * 0.7);
    view.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.3, life, max: life, color, gravity, glow, size: size * (0.6 + r() * 0.8) });
  }
}

/** Turns game events into dust, sparkles and shakes. */
export function react(view, ev, run, shakeOn) {
  const theme = THEMES[run.level.theme];
  const near = (x, y) => Math.abs(x - run.p.x) < 420 && Math.abs(y - run.p.y) < 300;
  for (const e of ev) {
    const word = floaterFor(e, run);
    if (word) (view.floaters ??= []).push(word);
    switch (e.type) {
      case "land":
        view.squash = Math.min(0.45, e.impact / 1500);
        burst(view, e.x, e.y, Math.min(14, Math.floor(e.impact / 70)), "rgba(240,230,210,0.9)", e.impact / 5, 0.45, 300, 2.5);
        if (e.form === "stone" && e.impact > 500 && shakeOn) view.cam.shake = Math.max(view.cam.shake, 6);
        break;
      case "bounce":
        view.squash = Math.min(0.4, e.impact / 1600);
        break;
      case "jump":
        view.squash = -0.25;
        burst(view, e.x, e.y, 5, "rgba(240,230,210,0.8)", 90, 0.35, 200, 2);
        break;
      case "pad":
        view.squash = -0.45;
        burst(view, e.x, e.y, 14, "#ffd27a", 220, 0.5, 300, 3, true);
        break;
      case "seed":
        burst(view, e.x, e.y, 10, "#fff6c8", 140, 0.5, 0, 2.5, true);
        burst(view, e.x, e.y, 1, "#ffe9a0", 0, 0.35, 0, 26, true);
        break;
      case "secret":
        burst(view, e.x, e.y, 30, "#ff6fae", 240, 0.9, 100, 3.5, true);
        burst(view, e.x, e.y, 20, "#7fe0ff", 200, 0.9, 100, 3, true);
        burst(view, e.x, e.y, 1, "#ffd0ec", 0, 0.5, 0, 60, true);
        view.flash = 0.5;
        break;
      case "form":
        burst(view, e.x, e.y, 22, "#ffffff", 200, 0.6, 0, 3, true);
        view.flash = 0.25;
        break;
      case "checkpoint":
        burst(view, e.x, e.y - 30, 18, theme.accent, 160, 0.7, 200, 3, true);
        break;
      case "break":
        burst(view, e.x, e.y, 16, "#9a9086", 260, 0.7, 900, 4);
        if (shakeOn) view.cam.shake = Math.max(view.cam.shake, 8);
        break;
      case "thud":
        if (shakeOn && near(e.x, e.y)) view.cam.shake = Math.max(view.cam.shake, 4);
        burst(view, e.x, e.y, 6, "#fff", 120, 0.4, 400, 2);
        break;
      case "death":
        burst(view, e.x, e.y, 26, "#c8e06a", 280, 0.9, 700, 4);
        if (shakeOn) view.cam.shake = Math.max(view.cam.shake, 10);
        break;
      case "finish":
        burst(view, e.x, e.y, 40, theme.accent, 300, 1.2, 200, 4, true);
        burst(view, e.x, e.y, 30, "#fff6c8", 260, 1.2, 200, 3, true);
        break;
      default:
    }
  }
}

function updateEffects(view, run, dt) {
  for (const q of view.particles) {
    q.life -= dt;
    q.vy += q.gravity * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
  }
  view.particles = view.particles.filter((q) => q.life > 0);
  for (const f of view.floaters ?? []) f.age += dt;
  view.floaters = (view.floaters ?? []).filter((f) => floaterLook(f.age));
  view.squash += (0 - view.squash) * Math.min(1, dt * 12);
  view.flash = Math.max(0, view.flash - dt);
  view.cam.shake = Math.max(0, view.cam.shake - dt * 30);

  // Camera: lead the hero in the direction of travel, follow smoothly, stay inside the level.
  const p = run.p;
  const L = run.level;
  const lead = Math.max(-140, Math.min(140, p.vx * 0.45));
  const tx = p.x + lead - view.vw / 2;
  const ty = p.y - view.vh * 0.58 + Math.max(-60, Math.min(80, p.vy * 0.12));
  const k = Math.min(1, dt * 5);
  view.cam.x += (tx - view.cam.x) * k;
  view.cam.y += (ty - view.cam.y) * Math.min(1, dt * 4);
  const maxX = L.W * T - view.vw;
  const maxY = L.H * T - view.vh;
  view.cam.x = maxX < 0 ? maxX / 2 : Math.max(0, Math.min(maxX, view.cam.x));
  view.cam.y = maxY < 0 ? maxY : Math.max(Math.min(0, maxY), Math.min(maxY, view.cam.y));
}

// ----------------------------------------------------------------------------- tiles

function tileNoise(c, r) {
  return ((c * 73856093) ^ (r * 19349663)) >>> 0;
}


// Earth: soil that darkens with depth, lit and shaded edges, pebbles, a scalloped grass lip.
const SOIL = new Map();
function soil(T_, depth) {
  const key = `${T_.ground}|${depth}`;
  let v = SOIL.get(key);
  if (!v) {
    v = { base: mix(T_.ground, "#1c1008", depth * 0.035), dark: mix(T_.ground2, "#0c0604", depth * 0.035), light: mix(T_.ground, "#ffe6b0", 0.16 - depth * 0.012) };
    SOIL.set(key, v);
  }
  return v;
}

export function drawEarth(ctx, at, solidish, c, r, x, y, T_) {
  let depth = 0;
  while (depth < 8 && solidish(at(c, r - 1 - depth))) depth++;
  const col = soil(T_, depth);
  const n = tileNoise(c, r);
  ctx.fillStyle = col.base;
  ctx.fillRect(x, y, T + 0.5, T + 0.5);
  // Pebbles and roots: a few darker flecks and one lit pebble, placed by the tile's hash.
  ctx.fillStyle = col.dark;
  ctx.fillRect(x + (n % 20) + 3, y + ((n >> 5) % 18) + 8, 5, 3);
  ctx.fillRect(x + ((n >> 9) % 18) + 6, y + ((n >> 13) % 12) + 16, 4, 3);
  ctx.fillRect(x + ((n >> 3) % 22) + 2, y + ((n >> 17) % 10) + 21, 3, 2);
  ctx.fillStyle = col.light;
  const px = x + ((n >> 7) % 20) + 5;
  const py = y + ((n >> 11) % 14) + 10;
  ctx.beginPath();
  ctx.ellipse(px, py, 3.2, 2.2, 0, 0, TAU);
  ctx.fill();
  // Edges against open air: lit on the left, shaded on the right and underneath.
  if (!solidish(at(c - 1, r))) { ctx.fillStyle = "rgba(255,235,190,0.2)"; ctx.fillRect(x, y, 2, T); }
  if (!solidish(at(c + 1, r))) { ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(x + T - 3, y, 3, T); }
  if (!solidish(at(c, r + 1))) { ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fillRect(x, y + T - 5, T, 5); }
  if (depth === 0) {
    // Shadow the grass lip casts on the soil, then the lip with its hanging scallops and blades.
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(x, y + 8, T + 0.5, 3);
    ctx.fillStyle = T_.top;
    ctx.fillRect(x, y, T + 0.5, 8);
    ctx.fillStyle = T_.top2;
    for (let k = 0; k < 4; k++) {
      const h = 2 + ((n >> (k * 3)) % 4);
      ctx.fillRect(x + k * 8 + 1, y + 6, 6, h);
    }
    ctx.fillStyle = mix(T_.top, "#ffffff", 0.32);
    ctx.fillRect(x, y, T + 0.5, 2);
    if (T_.brick) {
      // Brick, not turf: joints instead of blades, so nothing here reads as a spike.
      ctx.fillStyle = "rgba(60,20,10,0.35)";
      ctx.fillRect(x + 15 + ((c + r) % 2) * 8, y + 2, 2, 6);
      ctx.fillRect(x, y + 4, T, 1);
      return;
    }
    ctx.fillStyle = T_.top;
    for (let k = 0; k < 5; k++) {
      const bx = x + k * 6.4 + ((n >> (k + 2)) % 3);
      const bh = 3 + ((n >> (k * 2)) % 4);
      ctx.beginPath();
      ctx.moveTo(bx, y + 1);
      ctx.lineTo(bx + 1.6, y - bh);
      ctx.lineTo(bx + 3.2, y + 1);
      ctx.fill();
    }
  }
}

function drawTiles(ctx, run, c0, c1, r0, r1, t, T_) {
  const L = run.level;
  const at = (c, r) => {
    if (c < 0 || c >= L.W) return "#";
    if (r < 0 || r >= L.H) return ".";
    const i = r * L.W + c;
    return run.broken.has(i) ? "." : L.grid[i];
  };
  const solidish = (ch) => SOLID.has(ch) || ch === "F" || ch === "/" || ch === "\\";
  const inFake = (c, r) => Math.floor(run.p.x / T) === c && Math.floor(run.p.y / T) === r;

  // Water first, one rectangle per run, so translucent tiles never overlap into seams.
  ctx.fillStyle = T_.water;
  for (let r = r0; r <= r1; r++) {
    let start = -1;
    for (let c = c0; c <= c1 + 1; c++) {
      const wet = c <= c1 && at(c, r) === "~";
      if (wet && start < 0) start = c;
      if (!wet && start >= 0) {
        ctx.fillRect(start * T, r * T, (c - start) * T, T);
        start = -1;
      }
    }
  }
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const ch = at(c, r);
      const x = c * T;
      const y = r * T;
      if (ch === "#" || ch === "F") {
        if (ch === "F") ctx.globalAlpha = inFake(c, r) || inFake(c - 1, r) || inFake(c + 1, r) ? 0.45 : 1;
        drawEarth(ctx, at, solidish, c, r, x, y, T_);
        ctx.globalAlpha = 1;
      } else if (ch === "/" || ch === "\\") {
        ctx.fillStyle = T_.ground;
        ctx.beginPath();
        if (ch === "/") { ctx.moveTo(x, y + T); ctx.lineTo(x + T, y); ctx.lineTo(x + T, y + T); }
        else { ctx.moveTo(x, y); ctx.lineTo(x + T, y + T); ctx.lineTo(x, y + T); }
        ctx.fill();
        ctx.strokeStyle = T_.top;
        ctx.lineWidth = 7;
        ctx.beginPath();
        if (ch === "/") { ctx.moveTo(x, y + T + 2); ctx.lineTo(x + T, y + 2); }
        else { ctx.moveTo(x, y + 2); ctx.lineTo(x + T, y + T + 2); }
        ctx.stroke();
      } else if (ch === "=") {
        ctx.fillStyle = T_.ledge;
        ctx.fillRect(x, y, T + 0.5, 9);
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.fillRect(x + T - 3, y, 2, 9);
        ctx.fillRect(x, y + 7, T, 2);
      } else if (ch === "~") {
        if (at(c, r - 1) !== "~") {
          ctx.fillStyle = T_.waterTop;
          const w = Math.sin(t * 3 + c * 0.9) * 2;
          ctx.fillRect(x, y + 1 + w, T, 3);
        }
      } else if (ch === "^" || ch === "v") {
        ctx.fillStyle = "#e9d9a0";
        ctx.strokeStyle = "#8a7a4a";
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) {
          const sx = x + 3 + k * 9.5;
          ctx.beginPath();
          if (ch === "^") { ctx.moveTo(sx, y + T); ctx.lineTo(sx + 4.5, y + 10); ctx.lineTo(sx + 9, y + T); }
          else { ctx.moveTo(sx, y); ctx.lineTo(sx + 4.5, y + T - 10); ctx.lineTo(sx + 9, y); }
          ctx.fill();
          ctx.stroke();
        }
      } else if (ch === ">" || ch === "<") {
        ctx.fillStyle = "#3a3a44";
        ctx.fillRect(x, y, T + 0.5, T + 0.5);
        ctx.fillStyle = "#56566a";
        ctx.fillRect(x, y, T + 0.5, 9);
        ctx.fillStyle = "#ffcf4a";
        const dir = ch === ">" ? 1 : -1;
        const off = ((t * 110 * dir) % 16 + 16) % 16;
        for (let k = -1; k < 2; k++) {
          const ax = x + off + k * 16;
          if (ax < x - 2 || ax > x + T - 6) continue;
          ctx.beginPath();
          ctx.moveTo(ax + (dir > 0 ? 0 : 6), y + 2);
          ctx.lineTo(ax + (dir > 0 ? 6 : 0), y + 4.5);
          ctx.lineTo(ax + (dir > 0 ? 0 : 6), y + 7);
          ctx.fill();
        }
      } else if (ch === "X") {
        ctx.fillStyle = "#9a9086";
        ctx.fillRect(x, y, T + 0.5, T + 0.5);
        ctx.strokeStyle = "#5a5048";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 4);
        ctx.lineTo(x + 14, y + 15);
        ctx.lineTo(x + 10, y + 22);
        ctx.moveTo(x + 14, y + 15);
        ctx.lineTo(x + 26, y + 12);
        ctx.moveTo(x + 18, y + 30);
        ctx.lineTo(x + 22, y + 20);
        ctx.stroke();
      } else if (ch === "B") {
        ctx.fillStyle = "#8a5a22";
        ctx.fillRect(x, y + 4, T + 0.5, T - 4);
        ctx.fillStyle = "#c98f3a";
        ctx.beginPath();
        ctx.ellipse(x + T / 2, y + 5, T / 2, 6, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#7a4a12";
        ctx.lineWidth = 1;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU;
          ctx.beginPath();
          ctx.moveTo(x + T / 2, y + 5);
          ctx.lineTo(x + T / 2 + Math.cos(a) * 12, y + 5 + Math.sin(a) * 4);
          ctx.stroke();
        }
        ctx.fillStyle = "#ffe08a";
        ctx.beginPath();
        ctx.arc(x + T / 2, y + 5, 2.5, 0, TAU);
        ctx.fill();
      } else if (ch === "K") {
        ctx.fillStyle = "#6a4426";
        ctx.fillRect(x - 4, y + T - 10, T + 8, 10);
      } else if (ch === "R" || ch === "L" || ch === "U") {
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1.5;
        const n = tileNoise(c, r);
        for (let k = 0; k < 2; k++) {
          const ph = ((t * (ch === "U" ? 1.4 : 2.2) + ((n >> (k * 4)) % 100) / 100) % 1) * T;
          ctx.beginPath();
          if (ch === "U") { const sx = x + 8 + k * 14; ctx.moveTo(sx, y + T - ph); ctx.lineTo(sx, y + T - ph - 10); }
          else if (ch === "R") { const sy = y + 8 + k * 14; ctx.moveTo(x + ph, sy); ctx.lineTo(x + ph + 12, sy); }
          else { const sy = y + 8 + k * 14; ctx.moveTo(x + T - ph, sy); ctx.lineTo(x + T - ph - 12, sy); }
          ctx.stroke();
        }
      }
    }
  }
}

// ----------------------------------------------------------------------------- things

function drawThings(ctx, run, t, T_, x0, x1) {
  const L = run.level;
  const vis = (x) => x > x0 - 64 && x < x1 + 64;
  for (const e of L.exits) {
    if (!vis(e.x)) continue;
    const cx = e.x + e.w / 2;
    const base = e.y + e.h;
    ctx.fillStyle = "#7a3826";
    ctx.fillRect(cx - 30, base - 58, 8, 58);
    ctx.fillRect(cx + 22, base - 58, 8, 58);
    ctx.fillStyle = "#b2462e";
    ctx.beginPath();
    ctx.moveTo(cx - 40, base - 56);
    ctx.quadraticCurveTo(cx, base - 80, cx + 40, base - 56);
    ctx.lineTo(cx + 34, base - 50);
    ctx.lineTo(cx - 34, base - 50);
    ctx.fill();
    const glow = 0.5 + 0.3 * Math.sin(t * 3);
    ctx.fillStyle = `rgba(255,230,140,${glow})`;
    ctx.fillRect(cx - 22, base - 50, 44, 50);
    ctx.fillStyle = "#3a2010";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CỔNG LÀNG", cx, base - 60);
  }
  L.checkpoints.forEach((c, i) => {
    if (!vis(c.x)) return;
    const on = run.cp.idx === i;
    const base = c.y + R;
    ctx.strokeStyle = "#8a6a3a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.x, base);
    ctx.lineTo(c.x, base - 44);
    ctx.lineTo(c.x + 10, base - 40);
    ctx.stroke();
    ctx.fillStyle = on ? "#e8402e" : "#8a8a8a";
    ctx.beginPath();
    ctx.ellipse(c.x + 10, base - 30, 8, 10, 0, 0, TAU);
    ctx.fill();
    if (on) {
      ctx.fillStyle = `rgba(255,220,120,${0.3 + 0.15 * Math.sin(t * 4)})`;
      ctx.beginPath();
      ctx.arc(c.x + 10, base - 30, 16, 0, TAU);
      ctx.fill();
    }
  });
  L.seeds.forEach((s, i) => {
    if (run.seeds[i] || !vis(s.x)) return;
    const y = s.y + Math.sin(t * 3 + i) * 3;
    ctx.fillStyle = "#f4ead0";
    ctx.beginPath();
    ctx.ellipse(s.x, y, 6, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#7cc04f";
    ctx.beginPath();
    ctx.ellipse(s.x, y - 7, 3, 2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.arc(s.x - 2, y - 2, 1.6, 0, TAU);
    ctx.fill();
  });
  if (!run.secret && vis(L.secret.x)) {
    const s = L.secret;
    const y = s.y + Math.sin(t * 2.4) * 3;
    ctx.strokeStyle = "#8a6a3a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x, y + 14);
    ctx.lineTo(s.x, y + 2);
    ctx.stroke();
    ctx.fillStyle = "#ff4a6a";
    ctx.beginPath();
    ctx.ellipse(s.x, y - 2, 8, 6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.arc(s.x + 6, y - 8, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#3aa0ff";
    ctx.beginPath();
    ctx.moveTo(s.x - 8, y - 4);
    ctx.lineTo(s.x - 15, y - 10);
    ctx.lineTo(s.x - 12, y);
    ctx.fill();
    const sp = (t * 2) % 1;
    ctx.fillStyle = `rgba(255,255,255,${1 - sp})`;
    ctx.beginPath();
    ctx.arc(s.x + 10, y - 14 - sp * 6, 2, 0, TAU);
    ctx.fill();
  }
  for (const k of L.pickups) {
    if (!vis(k.x)) continue;
    const y = k.y + Math.sin(t * 2.6 + k.x) * 3;
    const active = run.p.form === k.form;
    ctx.globalAlpha = active ? 0.35 : 1;
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.arc(k.x, y, 14, 0, TAU);
    ctx.fill();
    if (k.form === "stone") {
      ctx.fillStyle = "#8a8682";
      ctx.beginPath();
      ctx.ellipse(k.x, y + 2, 10, 7, -0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#b5b0aa";
      ctx.beginPath();
      ctx.ellipse(k.x - 3, y - 1, 4, 2.5, -0.3, 0, TAU);
      ctx.fill();
    } else if (k.form === "balloon") {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(k.x, y + 8);
      ctx.quadraticCurveTo(k.x + 4, y + 14, k.x, y + 18);
      ctx.stroke();
      ctx.fillStyle = "#ff4a6a";
      ctx.beginPath();
      ctx.ellipse(k.x, y - 2, 9, 11, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.ellipse(k.x - 3, y - 6, 2.5, 4, -0.4, 0, TAU);
      ctx.fill();
    } else if (k.form === "sticky") {
      ctx.fillStyle = "#3f8f3a";
      ctx.beginPath();
      ctx.ellipse(k.x, y + 6, 13, 4, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.arc(k.x, y + 1, 9, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#e8dcc0";
      for (let g = 0; g < 5; g++) ctx.fillRect(k.x - 6 + g * 3, y - 2 + (g % 2) * 3, 2, 1.5);
    } else {
      ctx.fillStyle = "#6a4426";
      ctx.beginPath();
      ctx.arc(k.x, y, 9, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "#5fc8ff";
      ctx.fillRect(k.x - 8, y - 1, 16, 3);
      ctx.fillStyle = "#5fc8ff";
      ctx.beginPath();
      ctx.arc(k.x + 2, y - 8 - ((t * 20) % 6), 2.4, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const m of L.movers) {
    const at = moverAt(m, run.t);
    if (!vis(at.x)) continue;
    if (L.theme === "sapa") {
      ctx.fillStyle = "#c9a352";
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.roundRect(at.x + k * 16, at.y, 15, MOVER.h, 6);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(90,60,20,0.5)";
      ctx.fillRect(at.x + 4, at.y + 4, MOVER.w - 8, 2);
    } else {
      ctx.fillStyle = L.theme === "trung" ? "#b2462e" : "#5a3a22";
      ctx.beginPath();
      ctx.moveTo(at.x - 8, at.y);
      ctx.lineTo(at.x + MOVER.w + 8, at.y);
      ctx.lineTo(at.x + MOVER.w - 4, at.y + MOVER.h);
      ctx.lineTo(at.x + 4, at.y + MOVER.h);
      ctx.fill();
      ctx.fillStyle = L.theme === "trung" ? "#ffcf4a" : "#e9c46a";
      ctx.fillRect(at.x, at.y, MOVER.w, 3);
      if (L.theme === "tay") {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(at.x + 6, at.y + 7, 2, 0, TAU);
        ctx.fill();
      }
    }
  }
  for (const k of L.crushers) {
    if (!vis(k.x)) continue;
    const head = pestleAt(k, run.t);
    ctx.fillStyle = "#8a5a2c";
    ctx.fillRect(k.x + k.w / 2 - 4, k.top - 4, 8, head - k.top + 6);
    ctx.fillStyle = "#6a4426";
    ctx.beginPath();
    ctx.roundRect(k.x, head, k.w, PESTLE.head, 6);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(k.x + 3, head + 3, 4, PESTLE.head - 6);
  }
}

// ----------------------------------------------------------------------------- hero

const LOOKS = {
  normal: { a: "#c9e05a", b: "#6f9e2c", dot: "rgba(70,100,20,0.35)", r: 12.5 },
  stone: { a: "#bdb8b2", b: "#6a6560", dot: "rgba(40,36,32,0.5)", r: 12 },
  balloon: { a: "#e6fbc0", b: "#9fd46a", dot: "rgba(90,140,40,0.25)", r: 16 },
  sticky: { a: "#fffdf6", b: "#e3d6b8", dot: "rgba(160,140,100,0.45)", r: 13 },
};

function drawHero(ctx, view, run, t) {
  const p = run.p;
  if (!p.alive) return;
  const look = LOOKS[p.form];
  const stretch = Math.max(-0.3, Math.min(0.3, -p.vy / 3000));
  const sq = view.squash;
  const sx = 1 + sq * 0.9 - stretch * 0.5;
  const sy = 1 - sq + stretch;
  const r = look.r;
  ctx.save();
  ctx.translate(p.x, p.y + R - r * sy);
  if (p.cling) ctx.translate(p.cling * 2, 0);
  ctx.scale(sx, sy);
  if (p.form === "balloon") {
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.quadraticCurveTo(5 * Math.sin(t * 5), r + 10, 0, r + 18);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 1, 0, 0, r);
  g.addColorStop(0, look.a);
  g.addColorStop(1, look.b);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  // The skin rolls with the ball; the face stays upright.
  ctx.save();
  ctx.rotate(p.roll);
  ctx.fillStyle = look.dot;
  for (let k = 0; k < 9; k++) {
    const a = k * 2.399;
    const d = r * (0.3 + ((k * 37) % 10) / 16);
    if (p.form === "sticky") ctx.fillRect(Math.cos(a) * d - 1.5, Math.sin(a) * d - 0.8, 3, 1.6);
    else {
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.1, 0, TAU);
      ctx.fill();
    }
  }
  if (p.form === "stone") {
    ctx.strokeStyle = "rgba(40,36,32,0.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-1, -2);
    ctx.lineTo(-4, 5);
    ctx.stroke();
  }
  if (p.form !== "stone") {
    ctx.fillStyle = "#4f8a2a";
    ctx.beginPath();
    ctx.ellipse(3, -r - 2, 6, 3, -0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#6a4426";
    ctx.fillRect(-1, -r - 3, 2, 4);
  }
  ctx.restore();
  const look2 = Math.max(-1, Math.min(1, p.vx / 200));
  const ex = look2 * 3;
  const blink = (t % 3.7) < 0.12;
  ctx.fillStyle = "#2a1a14";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(ex + side * 4.5, -2, 2, blink ? 0.4 : 2.6, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  if (!blink) for (const side of [-1, 1]) ctx.fillRect(ex + side * 4.5 + 0.4, -3.6, 1.1, 1.1);
  ctx.fillStyle = "rgba(255,120,140,0.45)";
  ctx.beginPath();
  ctx.ellipse(ex - 8, 2.5, 2.6, 1.6, 0, 0, TAU);
  ctx.ellipse(ex + 8, 2.5, 2.6, 1.6, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#2a1a14";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (Math.abs(p.vy) > 400) ctx.arc(ex, 4.5, 2, 0, TAU);
  else ctx.arc(ex, 3, 2.6, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.4, -r * 0.45, r * 0.25, r * 0.15, -0.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawChase(ctx, run, view, t) {
  const ch = run.level.chase;
  if (!ch) return;
  const L = run.level;
  if (ch.axis === "x") {
    const x = run.front;
    if (x < view.cam.x - 60) return;
    const top = view.cam.y - 40;
    const bottom = view.cam.y + view.vh + 40;
    ctx.fillStyle = L.theme === "tay" ? "rgba(47,111,159,0.9)" : "rgba(107,90,74,0.95)";
    ctx.beginPath();
    ctx.moveTo(view.cam.x - 60, top);
    for (let y = top; y <= bottom; y += 16) ctx.lineTo(x + Math.sin(y * 0.08 + t * 8) * 10, y);
    ctx.lineTo(view.cam.x - 60, bottom);
    ctx.fill();
    ctx.fillStyle = L.theme === "tay" ? "rgba(220,245,255,0.8)" : "rgba(160,140,120,0.9)";
    for (let y = top; y <= bottom; y += 22) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(y * 0.08 + t * 8) * 10, y, L.theme === "tay" ? 5 : 9, 0, TAU);
      ctx.fill();
    }
  } else {
    const y = run.front;
    if (y > view.cam.y + view.vh + 40) return;
    ctx.fillStyle = "rgba(110,72,36,0.95)";
    ctx.beginPath();
    ctx.moveTo(-20, L.H * T + 400);
    for (let x = -20; x <= L.W * T + 20; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.05 + t * 3) * 5);
    ctx.lineTo(L.W * T + 20, L.H * T + 400);
    ctx.fill();
    ctx.fillStyle = "rgba(160,110,60,0.8)";
    ctx.fillRect(-20, y - 2, L.W * T + 40, 3);
  }
}

// ----------------------------------------------------------------------------- frame

/** The y of the first solid tile under the hero within `reach` px, or null while it is airborne. */
export function groundBelow(run, reach = 140) {
  const L = run.level;
  const c = Math.floor(run.p.x / T);
  if (c < 0 || c >= L.W) return null;
  for (let y = run.p.y + R; y <= run.p.y + R + reach; y += 4) {
    const r = Math.floor(y / T);
    if (r < 0 || r >= L.H) continue;
    const i = r * L.W + c;
    if (!run.broken.has(i) && SOLID.has(L.grid[i])) return r * T;
  }
  return null;
}

/** A soft contact shadow that tightens and darkens as the hero comes down to the ground. */
function drawContactShadow(ctx, run) {
  if (!run.p.alive) return;
  const gy = groundBelow(run);
  if (gy === null) return;
  const gap = Math.max(0, gy - (run.p.y + R));
  const k = 1 - gap / 140;
  ctx.fillStyle = `rgba(20,10,0,${0.1 + 0.28 * k})`;
  ctx.beginPath();
  ctx.ellipse(run.p.x, gy + 1.5, 7 + 8 * k, 2 + 1.6 * k, 0, 0, TAU);
  ctx.fill();
}

const GRADE = { sapa: "130,185,255,0.05", trung: "255,160,70,0.09", tay: "255,225,140,0.05" };

/** Screen-space finish: a gentle colour grade, slow light shafts from the sun, a soft vignette. */
function drawFinish(ctx, view, theme, camX, t) {
  const { vw, vh } = view;
  ctx.fillStyle = `rgba(${GRADE[theme] ?? GRADE.sapa})`;
  ctx.fillRect(0, 0, vw, vh);
  const sun = THEMES[theme].sun;
  const sx = vw * sun.x - camX * 0.01;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(t * 0.25 + i * 2.1) * 18;
    const a = ctx.createLinearGradient(sx, 0, sx + (i - 1) * 110, vh);
    a.addColorStop(0, `rgba(${sun.glow},0.07)`);
    a.addColorStop(0.55, `rgba(${sun.glow},0.02)`);
    a.addColorStop(0.8, `rgba(${sun.glow},0)`);
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(sx - 12, 0);
    ctx.lineTo(sx + 12, 0);
    ctx.lineTo(sx + (i - 1) * 190 + 50 + sway, vh);
    ctx.lineTo(sx + (i - 1) * 190 - 50 + sway, vh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const v = ctx.createRadialGradient(vw / 2, vh / 2, vh * 0.45, vw / 2, vh / 2, vh * 1.05);
  v.addColorStop(0, "rgba(8,14,10,0)");
  v.addColorStop(1, "rgba(8,14,10,0.34)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, vw, vh);
}

export function draw(view, run, dt, t) {
  const { ctx, dpr, scale } = view;
  updateEffects(view, run, dt);
  const shake = view.cam.shake;
  const sx = shake ? (view.random() - 0.5) * shake : 0;
  const sy = shake ? (view.random() - 0.5) * shake : 0;
  const camX = view.cam.x + sx;
  const camY = view.cam.y + sy;
  const theme = run.level.theme;
  const T_ = THEMES[theme];

  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  drawBackground(ctx, theme, view.scenery, camX, camY, view.vw, view.vh, t);

  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, -camX * dpr * scale, -camY * dpr * scale);
  const c0 = Math.floor(camX / T) - 1;
  const c1 = Math.floor((camX + view.vw) / T) + 1;
  const r0 = Math.floor(camY / T) - 1;
  const r1 = Math.floor((camY + view.vh) / T) + 1;
  drawTiles(ctx, run, c0, c1, r0, r1, t, T_);
  drawThings(ctx, run, t, T_, camX, camX + view.vw);
  drawContactShadow(ctx, run);
  drawHero(ctx, view, run, t);
  for (const q of view.particles) {
    if (q.glow) continue;
    const k = Math.max(0, q.life / q.max);
    ctx.globalAlpha = Math.min(1, k * 1.4);
    ctx.fillStyle = q.color;
    ctx.beginPath();
    ctx.arc(q.x, q.y, (q.size / 2) * (0.45 + 0.55 * k), 0, TAU);
    ctx.fill();
  }
  // Sparkles are light, not paint: each is a soft halo added over the scene.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const q of view.particles) {
    if (!q.glow) continue;
    const k = Math.max(0, q.life / q.max);
    const r = Math.max(1, q.size * (0.45 + 0.55 * k)) * 1.7;
    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
    g.addColorStop(0, q.color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = Math.min(1, k * 1.2) * 0.85;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(q.x, q.y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  for (const f of view.floaters ?? []) {
    const look = floaterLook(f.age);
    if (!look) continue;
    ctx.save();
    ctx.translate(f.x, f.y + look.rise);
    ctx.scale(look.scale, look.scale);
    ctx.globalAlpha = look.alpha;
    ctx.font = `700 ${f.size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20, 28, 14, .75)";
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  drawChase(ctx, run, view, t);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  drawFinish(ctx, view, theme, camX, t);
  if (view.flash > 0) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.fillStyle = `rgba(255,255,255,${view.flash * 0.6})`;
    ctx.fillRect(0, 0, view.vw, view.vh);
  }
}

