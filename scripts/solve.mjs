// Finds a route to every level's exit and to its secret with the search bot
// (tests/support/solver.js) and saves them to tests/fixtures/solutions.json.
// The tests replay those routes through the real physics, which proves every level can be
// finished and every secret reached, in a fraction of a second.
//
// Run it after changing the physics or a map:   npm run solve            (all levels)
//                                               npm run solve -- w3-1    (some levels)

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEVELS } from "../src/core/levels/index.js";
import { solve } from "../tests/support/solver.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "tests", "fixtures", "solutions.json");
const only = process.argv.slice(2);
const CONFIGS = [[16, 2.5], [12, 2.5], [24, 2.5], [8, 2.5], [16, 1.5], [12, 4]];

const saved = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
let failed = 0;
for (const level of LEVELS) {
  if (only.length && !only.includes(level.id)) continue;
  saved[level.id] = {};
  for (const goal of ["exit", "secret"]) {
    const started = Date.now();
    let found = null;
    for (const [frames, weight] of CONFIGS) {
      const r = solve(level, { goal, frames, weight, budget: 60000 });
      if (r.ok) {
        found = { frames, moves: r.moves.join(""), time: Math.round(r.time * 10) / 10 };
        break;
      }
    }
    const took = ((Date.now() - started) / 1000).toFixed(1);
    if (found) {
      saved[level.id][goal] = found;
      console.log(`${level.id} ${goal.padEnd(6)} ${found.time}s in-game (${found.moves.length} moves, searched ${took}s)`);
    } else {
      failed++;
      console.log(`${level.id} ${goal.padEnd(6)} NOT FOUND (searched ${took}s)`);
    }
  }
}
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(saved, null, 2)}\n`);
console.log(failed ? `${failed} route(s) not found` : `Saved ${out}`);
process.exitCode = failed ? 1 : 0;
