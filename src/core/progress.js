// Saved progress: best result per level, unlocks, collection and settings. Plain data, never
// mutated in place; whatever comes out of storage is cleaned before use.

import { LEVELS } from "./levels/index.js";
import { cleanName } from "./text.js";

export const DEFAULT_SETTINGS = Object.freeze({ sound: true, shake: true, touch: "auto" });

export function emptyProgress() {
  return { version: 1, name: "", levels: {}, settings: { ...DEFAULT_SETTINGS } };
}

const num = (v, lo, hi, fallback) => (Number.isFinite(v) && v >= lo && v <= hi ? v : fallback);

/** Turns anything (a parsed save, junk, null) into valid progress. */
export function cleanProgress(raw) {
  const p = emptyProgress();
  if (!raw || typeof raw !== "object") return p;
  p.name = cleanName(raw.name);
  const s = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
  p.settings = {
    sound: typeof s.sound === "boolean" ? s.sound : DEFAULT_SETTINGS.sound,
    shake: typeof s.shake === "boolean" ? s.shake : DEFAULT_SETTINGS.shake,
    touch: ["auto", "on", "off"].includes(s.touch) ? s.touch : DEFAULT_SETTINGS.touch,
  };
  const levels = raw.levels && typeof raw.levels === "object" ? raw.levels : {};
  for (const level of LEVELS) {
    const r = levels[level.id];
    if (!r || typeof r !== "object" || r.done !== true) continue;
    p.levels[level.id] = {
      done: true,
      stars: Math.round(num(r.stars, 1, 3, 1)),
      best: num(r.best, 0, 36000, null),
      seeds: Math.round(num(r.seeds, 0, level.seeds.length, 0)),
      secret: r.secret === true,
    };
  }
  return p;
}

/** A level is open when it is the first one or the one before it has been finished. */
export function isUnlocked(progress, index) {
  return index === 0 || Boolean(progress.levels[LEVELS[index - 1]?.id]?.done);
}

/** Records a finished run. Returns the new progress and what improved. */
export function recordResult(progress, sum) {
  if (!sum.finished) return { progress, newBest: false, moreStars: false, firstClear: false, newSecret: false, unlocked: null };
  const old = progress.levels[sum.id];
  const index = LEVELS.findIndex((l) => l.id === sum.id);
  const wasOpen = isUnlocked(progress, index + 1);
  const entry = {
    done: true,
    stars: Math.max(old?.stars ?? 0, sum.stars),
    best: old?.best == null ? sum.time : Math.min(old.best, sum.time),
    seeds: Math.max(old?.seeds ?? 0, sum.seeds),
    secret: Boolean(old?.secret) || sum.secret,
  };
  const next = { ...progress, levels: { ...progress.levels, [sum.id]: entry } };
  const nextLevel = LEVELS[index + 1];
  return {
    progress: next,
    newBest: !old || sum.time < old.best,
    moreStars: sum.stars > (old?.stars ?? 0),
    firstClear: !old,
    newSecret: sum.secret && !old?.secret,
    unlocked: nextLevel && !wasOpen && isUnlocked(next, index + 1) ? nextLevel.id : null,
  };
}

export function totals(progress) {
  let stars = 0;
  let secrets = 0;
  let cleared = 0;
  for (const level of LEVELS) {
    const r = progress.levels[level.id];
    if (!r) continue;
    cleared++;
    stars += r.stars;
    if (r.secret) secrets++;
  }
  return { stars, maxStars: LEVELS.length * 3, secrets, cleared, levels: LEVELS.length };
}

const TITLES = [
  [0, "Quả Bưởi Non"],
  [8, "Bưởi Lăn Bản"],
  [18, "Bưởi Vượt Đèo"],
  [30, "Bưởi Ba Miền"],
  [45, "Bưởi Huyền Thoại"],
];

export function titleFor(progress) {
  const { stars } = totals(progress);
  let title = TITLES[0][1];
  for (const [need, name] of TITLES) if (stars >= need) title = name;
  return title;
}
