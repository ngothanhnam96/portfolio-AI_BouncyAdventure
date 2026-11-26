# 04 · Testing

`npm test` runs `node --test`: 40 tests in about half a second, with no dependencies.

| Suite | What it proves |
|-------|----------------|
| `physics.test.js` | Standing is stable. Running speed is capped. A full jump rises 3–3.5 tiles and a tap much less. Coyote time and jump buffering work inside their windows and not outside. No tunnelling, even at 5000 px/s, for every form. Slopes can be climbed, and a released ball rolls down. One-way ledges: jump through, stand, drop with ↓. |
| `forms.test.js` | Water: normal floats, stone sinks to the floor, balloon rides high. Fall speeds. Wind pushes balloon > normal > stone; a headwind stops normal but not stone. Sticky climbs a wall and hops on top; normal cannot. Stone smashes cracked blocks; normal stands on them. The pickup order and the well. Drum heights per form. Conveyors. |
| `hazards.test.js` | Spikes kill, then respawn at the start. Falling out of the level kills. Checkpoints restore position and form. A pestle is safe while up and deadly while down. Platforms carry you and wait at their ends. Chase fronts kill and pull back after a respawn. |
| `levels.test.js` | 3 worlds × 5 levels, each ending in a chase (two runs, one climb). Maps use only legend characters, with one start, one secret and an exit. Things are not inside rock, and the start stands on something. Each world brings its form. **Every saved exit route reaches the gate without dying and inside par with 5 s to spare. Every saved secret route reaches the tò he.** The bot solves level 1-1 live. |
| `rules.test.js` | Star thresholds, including exactly par. Results only improve and never mutate. Strict unlock order. Save round-trip and junk cleaning. Titles. |
| `determinism.test.js` | The same random input sequence gives an identical run on all 15 levels. Clones are independent. Seeded random numbers and scenery are stable. |
| `text.test.js` | `esc()` and `cleanName()`. The player's name only reaches HTML through `esc()`. |

## The saved routes

`tests/fixtures/solutions.json` holds, for every level, a route to the exit and a route to the
secret, written as move digits with a step length. They come from the search bot
(`tests/support/solver.js`), run by `npm run solve`.

The tests replay them through the real physics, so each route is a proof that the level can be
finished, not an estimate. If you change the physics or a map and a replay test fails, run
`npm run solve` (or `npm run solve -- w2-3` for some levels). If the bot cannot find a route, the
level probably became impossible.

## Browser playthrough

The browser check is a headless Chrome script driven over the DevTools protocol.

**Screen sizes:** desktop at 1280 × 760 and a phone at 390 × 844 with touch emulation.

**Checks:**
- **Pages:** the title, the map and play have no horizontal scroll.
- **Name:** a name with markup is shown escaped.
- **Map:** only level 1 is open.
- **Controls:**
  - Holding → (desktop) or pressing the on-screen right chevron (phone) rolls the hero right.
  - Space makes it jump.
- **A full level:**
  - The saved route for 1-1 is replayed through the page with `?debug` (`__bn.freeze()` and
    `__bn.step()`).
  - The result card appears and the progress is saved.
- **Rendering:** levels from the other two worlds render.
- **Pause:** P opens the pause menu.
- **Console:** no errors or warnings.
