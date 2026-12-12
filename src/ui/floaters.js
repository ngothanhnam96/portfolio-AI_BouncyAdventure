// Little words that float up from where something happened: a seed, a checkpoint, a new form.
// Pure helpers: `floaterFor` decides what is said, `floaterLook` how it moves. render.js draws it.

import { FORMS } from "../core/tiles.js";

export const FLOATER_LIFE = 1.1;

/** The floater a game event asks for, or null. `run` supplies the running seed count. */
export function floaterFor(ev, run) {
  switch (ev.type) {
    case "seed":
      return { x: ev.x, y: ev.y - 14, text: `${run.seedCount}/${run.level.seeds.length}`, color: "#fff0b0", size: 13, age: 0 };
    case "secret":
      return { x: ev.x, y: ev.y - 20, text: "Tò he bí mật!", color: "#ff9ad5", size: 16, age: 0 };
    case "checkpoint":
      return { x: ev.x, y: ev.y - 40, text: "Điểm hồi sinh", color: "#bff0a0", size: 13, age: 0 };
    case "form":
      return { x: ev.x, y: ev.y - 30, text: FORMS[ev.form]?.name ?? "", color: "#ffffff", size: 15, age: 0 };
    default:
      return null;
  }
}

/** Where a floater is `age` seconds in: it rises, pops in a little, and fades near the end. */
export function floaterLook(age) {
  if (age < 0 || age >= FLOATER_LIFE) return null;
  const u = age / FLOATER_LIFE;
  const pop = age < 0.14 ? 0.6 + (age / 0.14) * 0.55 : age < 0.26 ? 1.15 - ((age - 0.14) / 0.12) * 0.15 : 1;
  return { rise: -34 * (1 - (1 - u) * (1 - u)), scale: pop, alpha: u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1 };
}
