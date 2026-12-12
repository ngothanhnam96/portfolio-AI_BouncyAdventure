// The three worlds' colours and their parallax backgrounds, drawn on canvas from code.
// buildScenery() is pure and seeded, so the same level always gets the same skyline.

import { hash, rng } from "../core/rng.js";

export const THEMES = {
  sapa: {
    sky: ["#8fbfe0", "#dcebf0"], mist: "rgba(255,255,255,0.35)",
    far: "#7b98ad", mid: "#5f8f5a", near: "#3f6f3a",
    ground: "#7a5232", ground2: "#5e3d24", top: "#6cbf4a", top2: "#4f9a36",
    ledge: "#c9a352", water: "rgba(80,170,215,0.62)", waterTop: "#c8ecff",
    accent: "#e85d4a", front: "#6b5a4a",
    sun: { x: 0.74, y: 86, color: "#fff4d0", glow: "255,236,190", r: 26 }, paddy: ["#9fc65a", "#5e9a3e"],
  },
  trung: {
    sky: ["#f3b56b", "#fde6bf"], mist: "rgba(255,236,200,0.3)",
    far: "#c98a5a", mid: "#a9563a", near: "#7a3826",
    ground: "#d9a441", ground2: "#b98430", top: "#b2462e", top2: "#8a3322",
    ledge: "#8a5a2c", water: "rgba(60,140,175,0.62)", waterTop: "#bfe6f2",
    accent: "#ffcf4a", front: "#5b3a22", brick: true,
    sun: { x: 0.8, y: 92, color: "#fff0b8", glow: "255,206,120", r: 36 },
  },
  tay: {
    sky: ["#79cbe2", "#e6f6ef"], mist: "rgba(255,255,255,0.25)",
    far: "#5f9f7a", mid: "#3f7f5a", near: "#2c5f42",
    ground: "#6b4a2b", ground2: "#523720", top: "#7cc04f", top2: "#5a9a38",
    ledge: "#a3743c", water: "rgba(70,150,145,0.66)", waterTop: "#d2f3e8",
    accent: "#ff8a3c", front: "#2f6f9f",
    sun: { x: 0.2, y: 100, color: "#fffbe0", glow: "255,240,170", r: 28 },
  },
};

const STRIP = 1600; // background layers repeat every 1600 px

/** Seeded shapes for a level's three parallax layers. */
export function buildScenery(theme, seed) {
  const r = rng(hash(`${theme}:${seed}`));
  const ridge = (n, base, amp) => {
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push([(i / n) * STRIP, base - amp * (0.35 + 0.65 * r())]);
    pts[n][1] = pts[0][1];
    return pts;
  };
  const props = (count, kind) => Array.from({ length: count }, () => ({ x: r() * STRIP, s: 0.7 + r() * 0.6, kind }));
  if (theme === "sapa") {
    return {
      far: { ridge: ridge(22, 230, 170), factor: 0.12, sharp: true },
      mid: { ridge: ridge(16, 280, 90), factor: 0.3, terraces: true },
      near: { props: props(9, "pine"), factor: 0.55 },
      clouds: props(6, "cloud").map((c) => ({ ...c, y: 30 + r() * 90 })),
    };
  }
  if (theme === "trung") {
    return {
      far: { ridge: ridge(8, 250, 120), factor: 0.12 },
      mid: { roofs: props(10, "roof"), factor: 0.3 },
      near: { props: props(12, "lantern"), factor: 0.55 },
      clouds: props(4, "cloud").map((c) => ({ ...c, y: 30 + r() * 70 })),
    };
  }
  return {
    far: { ridge: ridge(20, 275, 40), factor: 0.12 },
    mid: { props: props(11, "palm"), factor: 0.3 },
    near: { props: props(5, "palm").map((p) => ({ ...p, s: p.s * 1.5 })), factor: 0.55 },
    clouds: props(5, "cloud").map((c) => ({ ...c, y: 30 + r() * 80 })),
  };
}

/** "#rrggbb" mixed toward `to` by t (0..1), as "rgb(r,g,b)". */
export function mix(hex, to, t) {
  const c = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const a = c(hex);
  const b = c(to);
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(",")})`;
}

/** A smooth curve through the points, shifted by (ox, dy); `move` starts a new subpath. */
function curve(ctx, pts, ox, dy, move = true) {
  const n = pts.length;
  const P = (i) => [pts[i][0] + ox, pts[i][1] + dy];
  const first = P(0);
  if (move) ctx.moveTo(first[0], first[1]); else ctx.lineTo(first[0], first[1]);
  for (let i = 1; i < n - 1; i++) {
    const p = P(i);
    const q = P(i + 1);
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  const last = P(n - 1);
  ctx.lineTo(last[0], last[1]);
}

function ridgePath(ctx, pts, offset, h, sharp = false) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + offset, h);
  if (sharp) for (const [x, y] of pts) ctx.lineTo(x + offset, y);
  else curve(ctx, pts, offset, 0, false);
  ctx.lineTo(pts[pts.length - 1][0] + offset, h);
  ctx.closePath();
  ctx.fill();
}

/** Rice terraces: bands that follow the ridge, alternating paddy and water, each with a lit lip. */
function terraces(ctx, pts, offset, T) {
  const [a, b] = T.paddy;
  for (let k = 0; k < 9; k++) {
    const d0 = k * 13;
    const d1 = d0 + 13;
    ctx.beginPath();
    curve(ctx, pts, offset, d0);
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + offset, pts[i][1] + d1);
    ctx.closePath();
    ctx.fillStyle = mix(k % 2 ? a : b, T.mid, 0.4 + k * 0.03);
    ctx.fill();
    ctx.beginPath();
    curve(ctx, pts, offset, d0);
    ctx.strokeStyle = "rgba(255,255,235,0.28)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    curve(ctx, pts, offset, d1 - 1);
    ctx.strokeStyle = "rgba(20,50,20,0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawProp(ctx, p, x, base, t, T) {
  const s = p.s;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(s, s);
  if (p.kind === "pine") {
    ctx.fillStyle = T.near;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-26 + i * 5, -20 - i * 26);
      ctx.lineTo(0, -62 - i * 26);
      ctx.lineTo(26 - i * 5, -20 - i * 26);
      ctx.fill();
    }
    ctx.fillRect(-4, -22, 8, 22);
  } else if (p.kind === "lantern") {
    const sway = Math.sin(t * 1.6 + p.x) * 0.08;
    ctx.rotate(sway);
    ctx.strokeStyle = "rgba(60,30,10,0.5)";
    ctx.beginPath();
    ctx.moveTo(0, -260);
    ctx.lineTo(0, -200);
    ctx.stroke();
    ctx.fillStyle = p.x % 3 < 1.5 ? "#e8402e" : "#ffb02e";
    ctx.beginPath();
    ctx.ellipse(0, -186, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,240,160,0.35)";
    ctx.beginPath();
    ctx.arc(0, -186, 26, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === "palm") {
    ctx.strokeStyle = T.mid;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14, -70, 4, -130);
    ctx.stroke();
    ctx.fillStyle = T.mid;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t + p.x) * 0.05;
      ctx.beginPath();
      ctx.ellipse(4 + Math.cos(a) * 30, -130 + Math.sin(a) * 18, 34, 7, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === "boat") {
    const bob = Math.sin(t * 2 + p.x) * 2;
    ctx.fillStyle = "#4a3020";
    ctx.beginPath();
    ctx.moveTo(-50, bob - 8);
    ctx.lineTo(50, bob - 8);
    ctx.lineTo(36, bob + 6);
    ctx.lineTo(-36, bob + 6);
    ctx.fill();
    ctx.fillStyle = "#e9c46a";
    ctx.beginPath();
    ctx.moveTo(-10, bob - 8);
    ctx.lineTo(0, bob - 22);
    ctx.lineTo(10, bob - 8);
    ctx.fill();
  }
  ctx.restore();
}

/** A cloud with a lit cap and a cool underside, so it has a front and a back. */
function drawCloud(ctx, x, y, s) {
  const lobes = [[0, 0, 1], [26, -8, 1.05], [52, 0, 0.95], [78, 3, 0.7]];
  const blob = (dy, k) => {
    ctx.beginPath();
    for (const [dx, oy, z] of lobes) { ctx.moveTo(x + dx * s + 28 * s * z * k, y + (oy + dy) * s); ctx.ellipse(x + dx * s, y + (oy + dy) * s, 28 * s * z * k, 14 * s * z * k, 0, 0, Math.PI * 2); }
    ctx.fill();
  };
  ctx.fillStyle = "rgba(150,175,205,0.55)";
  blob(4, 1);
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  blob(-1, 0.94);
}

/** Paints sky, distant scenery and clouds for a camera at (camX, camY) in a view vw × vh. */
export function drawBackground(ctx, theme, scenery, camX, camY, vw, vh, t) {
  const T = THEMES[theme];
  const g = ctx.createLinearGradient(0, 0, 0, vh);
  g.addColorStop(0, T.sky[0]);
  g.addColorStop(0.62, mix(T.sky[0], T.sky[1], 0.78));
  g.addColorStop(1, T.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);

  const lift = Math.max(-80, Math.min(80, -camY * 0.05));
  // Sun: a wide warm bloom, then the disc.
  const sun = T.sun;
  const sx = vw * sun.x - camX * 0.01;
  const sy = sun.y + lift * 0.3;
  const bloom = ctx.createRadialGradient(sx, sy, sun.r * 0.5, sx, sy, sun.r * 7);
  bloom.addColorStop(0, `rgba(${sun.glow},0.7)`);
  bloom.addColorStop(1, `rgba(${sun.glow},0)`);
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, vw, vh);
  ctx.fillStyle = sun.color;
  ctx.beginPath();
  ctx.arc(sx, sy, sun.r, 0, Math.PI * 2);
  ctx.fill();

  for (const c of scenery.clouds) {
    const x = ((((c.x - camX * 0.05 + t * 8) % STRIP) + STRIP) % STRIP) - 200;
    drawCloud(ctx, x, c.y + lift * 0.2, c.s);
  }
  const layer = (L, color, draw, up = 360) => {
    const off = -((camX * L.factor) % STRIP);
    ctx.save();
    ctx.translate(0, lift * L.factor * 2 + vh - up);
    ctx.fillStyle = color;
    for (let o = off - STRIP; o < vw + STRIP; o += STRIP) draw(o);
    ctx.restore();
  };
  // Distant ridge, hazed toward the sky so the layers read as depth.
  const farFill = ctx.createLinearGradient(0, vh - 360, 0, vh + 40);
  farFill.addColorStop(0, mix(T.far, "#ffffff", 0.18));
  farFill.addColorStop(1, mix(T.far, T.sky[1], 0.55));
  layer(scenery.far, farFill, (o) => ridgePath(ctx, scenery.far.ridge, o, 400, scenery.far.sharp));
  const haze = ctx.createLinearGradient(0, vh - 250, 0, vh - 90);
  haze.addColorStop(0, "rgba(255,255,255,0)");
  haze.addColorStop(0.6, T.mist);
  haze.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, vh - 250, vw, 160);
  layer(scenery.mid, mix(T.mid, T.sky[1], 0.12), (o) => {
    if (scenery.mid.ridge) {
      ridgePath(ctx, scenery.mid.ridge, o, 420);
      if (scenery.mid.terraces) terraces(ctx, scenery.mid.ridge, o, T);
    }
    if (scenery.mid.roofs) {
      for (const p of scenery.mid.roofs) {
        const x = p.x + o;
        const w = 70 * p.s;
        ctx.fillStyle = "#e7c27a";
        ctx.fillRect(x - w / 2, 300 - 40 * p.s, w, 120);
        ctx.fillStyle = "rgba(90,40,20,0.18)";
        ctx.fillRect(x + w / 4, 300 - 40 * p.s, w / 4, 120);
        ctx.fillStyle = T.mid;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 14, 302 - 40 * p.s);
        ctx.quadraticCurveTo(x, 270 - 60 * p.s, x + w / 2 + 14, 302 - 40 * p.s);
        ctx.fill();
      }
    }
    if (scenery.mid.props) for (const p of scenery.mid.props) drawProp(ctx, p, p.x + o, 330, t, T);
  }, 385);
  layer(scenery.near, T.near, (o) => {
    for (const p of scenery.near.props) drawProp(ctx, p, p.x + o, p.kind === "boat" ? 340 : 360, t, T);
  });
}
