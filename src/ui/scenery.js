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
  },
  trung: {
    sky: ["#f3b56b", "#fde6bf"], mist: "rgba(255,236,200,0.3)",
    far: "#c98a5a", mid: "#a9563a", near: "#7a3826",
    ground: "#d9a441", ground2: "#b98430", top: "#b2462e", top2: "#8a3322",
    ledge: "#8a5a2c", water: "rgba(60,140,175,0.62)", waterTop: "#bfe6f2",
    accent: "#ffcf4a", front: "#5b3a22",
  },
  tay: {
    sky: ["#79cbe2", "#e6f6ef"], mist: "rgba(255,255,255,0.25)",
    far: "#5f9f7a", mid: "#3f7f5a", near: "#2c5f42",
    ground: "#6b4a2b", ground2: "#523720", top: "#7cc04f", top2: "#5a9a38",
    ledge: "#a3743c", water: "rgba(70,150,145,0.66)", waterTop: "#d2f3e8",
    accent: "#ff8a3c", front: "#2f6f9f",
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
      far: { ridge: ridge(10, 230, 170), factor: 0.12 },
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

function ridgePath(ctx, pts, offset, h) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + offset, h);
  for (const [x, y] of pts) ctx.lineTo(x + offset, y);
  ctx.lineTo(pts[pts.length - 1][0] + offset, h);
  ctx.closePath();
  ctx.fill();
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

/** Paints sky, distant scenery and clouds for a camera at (camX, camY) in a view vw × vh. */
export function drawBackground(ctx, theme, scenery, camX, camY, vw, vh, t) {
  const T = THEMES[theme];
  const g = ctx.createLinearGradient(0, 0, 0, vh);
  g.addColorStop(0, T.sky[0]);
  g.addColorStop(1, T.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);

  const lift = Math.max(-80, Math.min(80, -camY * 0.05));
  if (theme === "trung") {
    ctx.fillStyle = "rgba(255,250,220,0.85)";
    ctx.beginPath();
    ctx.arc(vw * 0.78, 70 + lift * 0.3, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of scenery.clouds) {
    const x = ((((c.x - camX * 0.05 + t * 8) % STRIP) + STRIP) % STRIP) - 200;
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(x + k * 26 * c.s, c.y + lift * 0.2 + (k === 1 ? -8 : 0), 28 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const layer = (L, color, draw) => {
    const off = -((camX * L.factor) % STRIP);
    ctx.save();
    ctx.translate(0, lift * L.factor * 2 + vh - 360);
    ctx.fillStyle = color;
    for (let o = off - STRIP; o < vw + STRIP; o += STRIP) draw(o);
    ctx.restore();
  };
  layer(scenery.far, T.far, (o) => ridgePath(ctx, scenery.far.ridge, o, 400));
  ctx.fillStyle = T.mist;
  ctx.fillRect(0, 0, vw, vh);
  layer(scenery.mid, T.mid, (o) => {
    if (scenery.mid.ridge) {
      ridgePath(ctx, scenery.mid.ridge, o, 420);
      if (scenery.mid.terraces) {
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 2;
        for (let k = 1; k < 6; k++) {
          ctx.beginPath();
          for (const [x, y] of scenery.mid.ridge) ctx.lineTo(x + o, y + k * 22);
          ctx.stroke();
        }
      }
    }
    if (scenery.mid.roofs) {
      for (const p of scenery.mid.roofs) {
        const x = p.x + o;
        const w = 70 * p.s;
        ctx.fillStyle = "#e7c27a";
        ctx.fillRect(x - w / 2, 300 - 40 * p.s, w, 120);
        ctx.fillStyle = T.mid;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 14, 302 - 40 * p.s);
        ctx.quadraticCurveTo(x, 270 - 60 * p.s, x + w / 2 + 14, 302 - 40 * p.s);
        ctx.fill();
      }
    }
    if (scenery.mid.props) for (const p of scenery.mid.props) drawProp(ctx, p, p.x + o, 330, t, T);
  });
  layer(scenery.near, T.near, (o) => {
    for (const p of scenery.near.props) drawProp(ctx, p, p.x + o, p.kind === "boat" ? 340 : 360, t, T);
  });
}
