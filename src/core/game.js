// The run: one attempt at a level, advanced by step() at a fixed 1/120 s.
//
// The hero collides as a 22 px box and is drawn as a ball. Every step moves at most 6 px at a
// time and the fastest speed is under 9 px per step, so the hero can never pass through a tile.
// Nothing here is random: the same inputs always give the same run.

import { MOVER, PESTLE, moverAt, pestleAt } from "./level.js";
import { BUFFER, COYOTE, DT, FORMS, PAD, R, SOLID, TILE as T } from "./tiles.js";

const EPS = 1e-4;
const STEP_UP = 14; // a ledge this close to the hero's bottom is stepped onto (slope tops)
const SUB = 6; // max px per sub-move

export const NO_INPUT = Object.freeze({ left: false, right: false, jump: false, down: false });

function newHero(at, form) {
  return {
    x: at.x, y: at.y, vx: 0, vy: 0, form, alive: true,
    grounded: false, coyote: 0, buffer: 0, jumpHeld: false, jumping: false,
    cling: 0, lock: 0, plat: -1, slope: 0, face: 1, roll: 0,
  };
}

export function createRun(level) {
  const ch = level.chase;
  return {
    level,
    t: 0,
    p: newHero(level.spawn, "normal"),
    dead: 0,
    deaths: 0,
    seeds: level.seeds.map(() => false),
    seedCount: 0,
    secret: false,
    cp: { x: level.spawn.x, y: level.spawn.y, form: "normal", idx: -1 },
    broken: new Set(),
    finished: false,
    front: ch ? (ch.axis === "x" ? ch.start : level.H * T + ch.start) : 0,
  };
}

export function cloneRun(run) {
  return {
    ...run,
    p: { ...run.p },
    seeds: run.seeds.slice(),
    cp: { ...run.cp },
    broken: run.broken.size ? new Set(run.broken) : new Set(),
  };
}

// ----------------------------------------------------------------------------- tiles

export function tileAt(run, c, r) {
  const L = run.level;
  if (c < 0 || c >= L.W) return "#";
  if (r < 0 || r >= L.H) return ".";
  const i = r * L.W + c;
  if (run.broken.size && run.broken.has(i)) return ".";
  return L.grid[i];
}

const hit = { any: false, minTop: 0, maxBottom: 0, minLeft: 0, maxRight: 0, x: 0 };

/** Which solid tiles does a box overlap? Fills the shared `hit` record. */
function scan(run, x0, y0, x1, y1) {
  hit.any = false;
  hit.minTop = Infinity;
  hit.maxBottom = -Infinity;
  hit.minLeft = Infinity;
  hit.maxRight = -Infinity;
  hit.x = 0;
  const c0 = Math.floor(x0 / T);
  const c1 = Math.floor((x1 - EPS) / T);
  const r0 = Math.floor(y0 / T);
  const r1 = Math.floor((y1 - EPS) / T);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const ch = tileAt(run, c, r);
      if (!SOLID.has(ch)) continue;
      hit.any = true;
      if (ch === "X") hit.x++;
      hit.minTop = Math.min(hit.minTop, r * T);
      hit.maxBottom = Math.max(hit.maxBottom, r * T + T);
      hit.minLeft = Math.min(hit.minLeft, c * T);
      hit.maxRight = Math.max(hit.maxRight, c * T + T);
    }
  }
  return hit.any;
}

const solidBox = (run, x0, y0, x1, y1) => scan(run, x0, y0, x1, y1);

/** The slope surface under (x, bottom), or null when there is no slope there. */
function slopeSurface(run, x, bottom) {
  const c = Math.floor(x / T);
  const r = Math.floor((bottom - EPS) / T);
  for (const rr of [r, r - 1]) {
    const ch = tileAt(run, c, rr);
    if (ch !== "/" && ch !== "\\") continue;
    const lx = x - c * T;
    return { y: ch === "/" ? rr * T + T - lx : rr * T + lx, dir: ch === "/" ? 1 : -1 };
  }
  return null;
}

/** Distance from the hero's bottom down to the floor, if a floor is within `dist`; else -1. */
function floorBelow(run, p, dist, input) {
  const bottom = p.y + R;
  let best = Infinity;
  if (scan(run, p.x - R, bottom, p.x + R, bottom + dist)) best = hit.minTop - bottom;
  if (!input.down) {
    const r = Math.floor((bottom + dist) / T);
    for (let c = Math.floor((p.x - R) / T); c <= Math.floor((p.x + R - EPS) / T); c++) {
      if (tileAt(run, c, r) === "=" && r * T >= bottom - EPS) best = Math.min(best, r * T - bottom);
    }
  }
  const s = slopeSurface(run, p.x, bottom + dist);
  if (s && s.y >= bottom - 0.5) best = Math.min(best, s.y - bottom);
  let plat = -1;
  for (let i = 0; i < run.level.movers.length; i++) {
    const at = moverAt(run.level.movers[i], run.t);
    if (p.x + R > at.x && p.x - R < at.x + MOVER.w && at.y >= bottom - 0.5 && at.y - bottom <= dist && at.y - bottom < best) {
      best = at.y - bottom;
      plat = i;
    }
  }
  if (best > dist) return -1;
  p.plat = plat;
  return Math.max(0, best);
}

function moveX(run, p, dx, canStep) {
  const n = Math.max(1, Math.ceil(Math.abs(dx) / SUB));
  const sx = dx / n;
  for (let i = 0; i < n; i++) {
    p.x += sx;
    if (!scan(run, p.x - R, p.y - R, p.x + R, p.y + R)) continue;
    const top = hit.minTop;
    if (canStep && p.y + R - top <= STEP_UP && !solidBox(run, p.x - R, top - 2 * R, p.x + R, top)) {
      p.y = top - R;
      continue;
    }
    scan(run, p.x - R, p.y - R, p.x + R, p.y + R);
    p.x = sx > 0 ? hit.minLeft - R - EPS : hit.maxRight + R + EPS;
    p.vx = 0;
    return Math.sign(sx);
  }
  return 0;
}

/** Moves vertically. Returns how the hero landed, or null. */
function moveY(run, p, dy, input, ev) {
  const n = Math.max(1, Math.ceil(Math.abs(dy) / SUB));
  const sy = dy / n;
  const L = run.level;
  for (let i = 0; i < n; i++) {
    const prevBottom = p.y + R;
    p.y += sy;
    if (sy < 0) {
      if (scan(run, p.x - R, p.y - R, p.x + R, p.y + R)) {
        p.y = hit.maxBottom + R + EPS;
        p.vy = 0;
        p.jumping = false;
        return null;
      }
      continue;
    }
    const bottom = p.y + R;
    if (scan(run, p.x - R, p.y - R, p.x + R, p.y + R)) {
      if (p.form === "stone" && p.vy > 200 && hit.x) {
        // Bưởi Đá smashes the cracked blocks it lands on and keeps falling.
        const r = Math.floor((bottom - EPS) / T);
        for (let c = Math.floor((p.x - R) / T); c <= Math.floor((p.x + R - EPS) / T); c++) {
          if (tileAt(run, c, r) === "X") {
            run.broken.add(r * L.W + c);
            ev?.push({ type: "break", x: c * T + T / 2, y: r * T + T / 2 });
          }
        }
        p.vy *= 0.7;
        if (!scan(run, p.x - R, p.y - R, p.x + R, p.y + R)) continue;
      }
      const ch = tileAt(run, Math.floor(p.x / T), Math.floor(hit.minTop / T));
      p.y = hit.minTop - R;
      return { kind: ch === "B" ? "pad" : "floor", tile: ch };
    }
    if (!input.down) {
      const r = Math.floor((bottom - EPS) / T);
      for (let c = Math.floor((p.x - R) / T); c <= Math.floor((p.x + R - EPS) / T); c++) {
        if (tileAt(run, c, r) === "=" && prevBottom <= r * T + EPS && bottom > r * T) {
          p.y = r * T - R;
          return { kind: "floor", tile: "=" };
        }
      }
    }
    for (let k = 0; k < L.movers.length; k++) {
      const m = L.movers[k];
      const now = moverAt(m, run.t);
      const before = moverAt(m, run.t - DT);
      if (p.x + R > now.x && p.x - R < now.x + MOVER.w && prevBottom <= Math.max(now.y, before.y) + 1 && bottom >= now.y) {
        p.y = now.y - R;
        p.plat = k;
        return { kind: "plat", tile: "M" };
      }
    }
    const s = slopeSurface(run, p.x, bottom);
    if (s && bottom > s.y) {
      p.y = s.y - R;
      return { kind: "slope", tile: "/" };
    }
  }
  return null;
}

/** Lifts the hero out of a slope it walked into. */
function resolveSlope(run, p) {
  const s = slopeSurface(run, p.x, p.y + R);
  if (s && p.y + R > s.y && p.y + R - s.y <= 20) p.y = s.y - R;
}

/** Is there a wall right beside the hero? The level's own edges do not count: nothing to climb. */
function touchingSide(run, p, side) {
  const c = Math.floor((side > 0 ? p.x + R + 1 : p.x - R - 1) / T);
  if (c < 0 || c >= run.level.W) return false;
  return side > 0
    ? solidBox(run, p.x + R, p.y - R + 2, p.x + R + 1.5, p.y + R - 2)
    : solidBox(run, p.x - R - 1.5, p.y - R + 2, p.x - R, p.y + R - 2);
}

// ----------------------------------------------------------------------------- hazards & things

function overlapsHazard(run, p) {
  const x0 = p.x - R + 3;
  const x1 = p.x + R - 3;
  const y0 = p.y - R + 3;
  const y1 = p.y + R - 2;
  for (let r = Math.floor(y0 / T); r <= Math.floor(y1 / T); r++) {
    for (let c = Math.floor(x0 / T); c <= Math.floor(x1 / T); c++) {
      const ch = tileAt(run, c, r);
      if (ch === "^" && x1 > c * T + 5 && x0 < c * T + T - 5 && y1 > r * T + T * 0.45) return "spikes";
      if (ch === "v" && x1 > c * T + 5 && x0 < c * T + T - 5 && y0 < r * T + T * 0.55) return "spikes";
    }
  }
  for (const k of run.level.crushers) {
    const head = pestleAt(k, run.t);
    if (x1 > k.x && x0 < k.x + k.w && y0 < head + PESTLE.head && y1 > k.top) return "pestle";
  }
  const ch = run.level.chase;
  if (ch && (ch.axis === "x" ? x0 < run.front : y1 > run.front)) return "chase";
  if (p.y - R > run.level.H * T + 48) return "fall";
  return null;
}

function kill(run, why, ev) {
  run.p.alive = false;
  run.dead = 0.75;
  run.deaths++;
  ev?.push({ type: "death", why, x: run.p.x, y: run.p.y });
}

function respawn(run, ev) {
  const cp = run.cp;
  run.p = newHero(cp, cp.form);
  const ch = run.level.chase;
  if (ch) run.front = ch.axis === "x" ? Math.min(run.front, cp.x - 300) : Math.max(run.front, cp.y + 260);
  ev?.push({ type: "respawn", x: cp.x, y: cp.y });
}

function collect(run, p, ev) {
  const L = run.level;
  for (let i = 0; i < L.seeds.length; i++) {
    if (run.seeds[i]) continue;
    const s = L.seeds[i];
    if (Math.abs(s.x - p.x) < 18 && Math.abs(s.y - p.y) < 18) {
      run.seeds[i] = true;
      run.seedCount++;
      ev?.push({ type: "seed", x: s.x, y: s.y });
    }
  }
  const s = L.secret;
  if (s && !run.secret && Math.abs(s.x - p.x) < 20 && Math.abs(s.y - p.y) < 20) {
    run.secret = true;
    ev?.push({ type: "secret", x: s.x, y: s.y });
  }
  for (const k of L.pickups) {
    if (p.form !== k.form && Math.abs(k.x - p.x) < 20 && Math.abs(k.y - p.y) < 20) {
      p.form = k.form;
      p.cling = 0;
      ev?.push({ type: "form", form: k.form, x: k.x, y: k.y });
    }
  }
  for (let i = 0; i < L.checkpoints.length; i++) {
    const c = L.checkpoints[i];
    if (run.cp.idx !== i && Math.abs(c.x - p.x) < 20 && Math.abs(c.y - p.y) < 30) {
      run.cp = { x: c.x, y: c.y, form: p.form, idx: i };
      ev?.push({ type: "checkpoint", x: c.x, y: c.y });
    }
  }
  for (const e of L.exits) {
    if (p.x + R - 4 > e.x && p.x - R + 4 < e.x + e.w && p.y + R > e.y && p.y - R < e.y + e.h) {
      run.finished = true;
      ev?.push({ type: "finish", x: e.x + e.w / 2, y: e.y + e.h / 2 });
      return;
    }
  }
}

// ----------------------------------------------------------------------------- step

/**
 * Advances the run by one 1/120 s step. `input` is { left, right, jump, down } as held keys.
 * Things worth a sound or an effect are pushed to `ev` when it is given.
 */
export function step(run, input = NO_INPUT, ev = null) {
  if (run.finished) return;
  const L = run.level;
  const tPrev = run.t;
  run.t += DT;
  const ch = L.chase;
  if (ch) run.front += (ch.axis === "x" ? 1 : -1) * ch.speed * DT;
  if (ev) {
    for (const k of L.crushers) {
      if (pestleAt(k, tPrev) < k.bottom && pestleAt(k, run.t) >= k.bottom) ev.push({ type: "thud", x: k.x + k.w / 2, y: k.bottom + PESTLE.head });
    }
  }

  let p = run.p;
  if (!p.alive) {
    run.dead -= DT;
    if (run.dead <= 0) respawn(run, ev);
    return;
  }
  const F = FORMS[p.form];
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (input.jump && !p.jumpHeld) p.buffer = BUFFER;
  else p.buffer = Math.max(0, p.buffer - DT);
  p.jumpHeld = !!input.jump;
  p.lock = Math.max(0, p.lock - DT);

  // Ride a moving platform.
  if (p.plat >= 0) {
    const m = L.movers[p.plat];
    const a = moverAt(m, tPrev);
    const b = moverAt(m, run.t);
    moveX(run, p, b.x - a.x, false);
    p.y += b.y - a.y;
    if (b.y < a.y && solidBox(run, p.x - R, p.y - R, p.x + R, p.y + R)) {
      p.y -= b.y - a.y; // platform rose into a ceiling: the hero slips off instead
      p.plat = -1;
    }
  }

  // Where is the hero? Water is sampled a little below the centre so the hero floats half out.
  const cc = Math.floor(p.x / T);
  const here = tileAt(run, cc, Math.floor(p.y / T));
  const wy = p.y + 6;
  const wr = Math.floor(wy / T);
  const inWater = tileAt(run, cc, wr) === "~";
  let depth = 0;
  if (inWater) {
    let top = wr;
    while (tileAt(run, cc, top - 1) === "~") top--;
    depth = wy - top * T;
  }

  // Run.
  const go = p.lock > 0 ? 0 : dir;
  const max = F.run * (inWater ? 0.7 : 1);
  if (go) {
    // Speed up toward the top speed; above it (after a drum or a gust) ease back down.
    if (p.vx * go < max) p.vx = Math.min(max, p.vx * go + (p.grounded ? F.accel : F.airAccel) * DT) * go;
    else p.vx = Math.max(max, Math.abs(p.vx) - (p.grounded ? F.decel : F.airDecel) * DT) * go;
    p.face = go;
  } else {
    const rolling = p.grounded && p.slope && F.bounce > 0;
    const d = (p.grounded ? (rolling ? 120 : F.decel) : F.airDecel) * DT;
    p.vx = Math.abs(p.vx) <= d ? 0 : p.vx - Math.sign(p.vx) * d;
  }
  if (p.grounded && p.slope && F.bounce > 0) p.vx -= p.slope * 520 * DT; // a ball rolls downhill
  if ((here === "R" || here === "L") && F.wind) {
    const w = here === "R" ? 1 : -1;
    p.vx += w * 2000 * F.wind * DT;
    const cap = F.run + 170 * F.wind;
    if (Math.abs(p.vx) > cap) p.vx = Math.sign(p.vx) * cap;
  }

  // Jump: from the ground (with coyote time), the water surface, the pond floor or a wall.
  const canJump = p.coyote > 0 || p.cling !== 0
    || (inWater && F.water !== "sink" && depth < 30)
    || (inWater && F.water === "sink" && p.grounded);
  if (p.buffer > 0 && canJump) {
    if (p.cling) {
      p.vx = -p.cling * 290;
      p.vy = -F.jump * 0.95;
      p.lock = 0.16;
      p.face = -p.cling;
      p.cling = 0;
    } else {
      p.vy = -F.jump * (inWater ? (F.water === "sink" ? 0.75 : 0.92) : 1);
    }
    p.buffer = 0;
    p.coyote = 0;
    p.grounded = false;
    p.plat = -1;
    p.jumping = true;
    ev?.push({ type: "jump", x: p.x, y: p.y + R });
  }
  if (p.jumping && !p.jumpHeld && p.vy < 0) {
    p.vy *= 0.45; // let go early for a short hop
    p.jumping = false;
  }
  if (p.vy >= 0) p.jumping = false;

  // Fall, float or cling.
  if (p.cling) {
    p.vy = dir === p.cling ? -105 : 50;
  } else if (inWater) {
    if (F.water === "sink") p.vy = Math.min(p.vy + 700 * DT, 230);
    else if (F.water === "rise") p.vy -= 1500 * DT;
    else p.vy += (depth > 10 ? -1700 : 600) * DT;
    if (!p.jumping) p.vy *= 1 - (p.vy > 0 ? 9 : 5) * DT; // splash: falling in is braked hard
  } else {
    p.vy += F.gravity * DT;
    if (here === "U" && F.wind) {
      p.vy -= 2600 * F.wind * DT;
      const cap = p.form === "balloon" ? 420 : 320;
      if (p.vy < -cap) p.vy = -cap;
    }
    if (p.vy > F.maxFall) p.vy = F.maxFall;
  }

  // Conveyors carry whatever stands on them.
  let carry = 0;
  if (p.grounded) {
    const under = tileAt(run, cc, Math.floor((p.y + R + 2) / T));
    if (under === ">") carry = 110;
    else if (under === "<") carry = -110;
  }

  const wasGrounded = p.grounded;
  const wall = moveX(run, p, (p.vx + carry) * DT, wasGrounded);
  resolveSlope(run, p);
  const before = p.vy;
  p.plat = -1;
  let land = moveY(run, p, p.vy * DT, input, ev);
  if (!land && p.vy > 160 && !wasGrounded) {
    // A fast fall that stopped a hair above the floor still lands (bounce, dust, smash).
    const g = floorBelow(run, p, 0.5, input);
    if (g >= 0) land = moveY(run, p, g + 0.01, input, ev);
  }

  let grounded = false;
  if (land) {
    const impact = before;
    if (land.kind === "pad") {
      p.vy = -PAD * F.pad;
      p.jumping = false;
      ev?.push({ type: "pad", x: p.x, y: p.y + R });
    } else if (impact > 380 && F.bounce > 0 && !input.down && land.kind !== "slope") {
      p.vy = -impact * F.bounce;
      if (p.vy > -110) {
        p.vy = 0;
        grounded = true;
      } else ev?.push({ type: "bounce", x: p.x, y: p.y + R, impact });
    } else {
      p.vy = 0;
      grounded = true;
    }
    if (land.kind !== "pad") p.coyote = COYOTE;
    if (impact > 160) ev?.push({ type: "land", x: p.x, y: p.y + R, impact, form: p.form });
  } else if (p.vy >= 0) {
    const reach = wasGrounded && !p.jumping ? 10 : 0.5;
    const g = floorBelow(run, p, reach, input);
    if (g >= 0) {
      p.y += g;
      p.vy = 0;
      grounded = true;
    }
  }
  if (grounded) {
    p.coyote = COYOTE;
    const s = slopeSurface(run, p.x, p.y + R + 1);
    p.slope = s && Math.abs(s.y - (p.y + R)) < 2 ? s.dir : 0;
  } else {
    p.coyote = Math.max(0, p.coyote - DT);
    p.slope = 0;
    if (!land) p.plat = -1;
  }
  p.grounded = grounded;

  // Bưởi Xôi sticks to walls: hold toward the wall to climb, let go to slide, jump to leap off.
  if (F.sticky && (!grounded || (dir !== 0 && touchingSide(run, p, dir)))) {
    if (p.cling) {
      if (!touchingSide(run, p, p.cling)) {
        if (p.vy < 0) {
          p.vy = -340; // climbed over the top: hop onto the ledge
          p.vx = p.cling * 150;
        }
        p.cling = 0;
      } else if (dir === -p.cling) p.cling = 0;
    } else {
      const side = wall || dir;
      if (side && dir === side && touchingSide(run, p, side)) {
        p.cling = side;
        p.vx = 0;
        ev?.push({ type: "cling", x: p.x + side * R, y: p.y });
      }
    }
  } else p.cling = 0;

  p.roll += (p.vx * DT) / R;

  const why = overlapsHazard(run, p);
  if (why) {
    kill(run, why, ev);
    return;
  }
  collect(run, p, ev);
}

/** Seconds as "m:ss.d". */
export function clock(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest < 10 ? "0" : ""}${rest.toFixed(1)}`;
}
