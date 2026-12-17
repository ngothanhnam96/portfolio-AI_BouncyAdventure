// The three worlds, north to south, and every level parsed once.

import { parseLevel } from "../level.js";
import sapa from "./sapa.js";
import mientrung from "./mientrung.js";
import mientay from "./mientay.js";

export const WORLDS = [sapa, mientrung, mientay];

/** Every level in play order, parsed, with its world and its place in the journey. */
export const LEVELS = WORLDS.flatMap((world, w) =>
  world.levels.map((def, i) => ({ ...parseLevel({ ...def, world: world.id }), theme: world.theme, worldIndex: w, index: i })),
);

const BY_ID = new Map(LEVELS.map((l) => [l.id, l]));

export function levelById(id) {
  return BY_ID.get(id) ?? null;
}
