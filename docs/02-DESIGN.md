# 02 · Design

## Layout

```
index.html, styles.css         screens: title, map, play; one modal
src/main.js                    screens, the loop, input → rules → effects
src/core/                      pure rules, no DOM
  tiles.js                     tile size, timestep, forms, the map legend
  level.js                     text map → level; moving platforms and pestles over time
  game.js                      createRun / step / cloneRun: physics, hazards, pickups
  rules.js                     result and stars of a run
  progress.js                  saves, unlocks, totals, titles
  rng.js, text.js              seeded random, escaping
  levels/                      the three worlds as text maps
src/ui/                        canvas, sound, input, storage
  render.js                    camera, tiles, things, hero, particles, chase fronts
  scenery.js                   world colours, sun, parallax backgrounds, terraces, clouds
  titlescene.js                the live title backdrop and the map's world postcards
scripts/solve.mjs              finds and saves the bot routes
tests/support/solver.js        the search bot
```

## Physics

- **Timing:** the run advances in steps of 1/120 s. The page accumulates real time and runs as
  many steps as fit, so the game plays the same at any frame rate.
- **The hero's shape:** the hero collides as a 22 px box and is drawn as a ball, about 25 px
  across, or 32 px as Bưởi Bóng.
- **Moving and colliding:**
  - Movement is split into sub-moves of at most 6 px, x first, then y.
  - The fastest speeds stay under 9 px per step (920 px/s falling, 1060 px/s off a drum), so the
    hero cannot pass through a tile.
- **Slopes:** `/` and `\` tiles are solid below their diagonal. The hero's bottom centre snaps
  onto the surface, a ledge within 14 px is stepped onto (slope tops), and a grounded hero is
  held to the ground when walking down.
- **Jumping:**
  - Speed 620 px/s against gravity of 1800 px/s², which is about 3.3 tiles.
  - Letting go early cuts the rise speed to 45 %.
  - Coyote time is 0.1 s and the jump buffer is 0.12 s.
- **Landing:**
  - Faster than 380 px/s, the hero bounces back at 38 % for normal form.
  - Anything that touches the ground refreshes coyote time, so a jump pressed during a bounce
    still works.
  - A fast fall that stops a hair above the floor still counts as a landing.
- **Rolling:** on a slope a rolling form accelerates downhill, with light friction.
- **Water:** sampled 6 px below the centre. Floating forms bob with the surface; you can jump
  out from within 30 px of it.

## Forms

| | Run px/s | Gravity | Jump | Max fall | Wind | Bounce | Water |
|---|---|---|---|---|---|---|---|
| Bưởi | 235 | 1800 | 620 | 900 | ×1 | 0.38 | floats |
| Bưởi Đá | 175 | 2400 | 520 | 950 | ×0 | 0 | sinks, walks the bottom |
| Bưởi Bóng | 195 | 700 | 400 | 150 | ×2.2 | 0.5 | shoots up |
| Bưởi Xôi | 215 | 1800 | 600 | 900 | ×0.8 | 0.08 | floats; clings and climbs walls |

- **Wind:** pushes at 2000 px/s² × the form's factor. That is stronger than Bưởi's own
  acceleration, so only Bưởi Đá walks into a headwind.
- **Updrafts:** 2600 px/s² upward.
- **Bưởi Đá breaking blocks:** it breaks every cracked block it lands on at more than 200 px/s.
- **Bưởi Xôi climbing:**
  - Clinging needs a real wall tile; the level's own edges do not count.
  - Climbing over the top of a wall gives a small hop onto the ledge.

## Level format

- **Maps:** one character per 32 px tile; see `LEGEND` in `src/core/tiles.js`.
- **Objects:** `P E o S C 0–3 M N` leave water behind them when they sit between two water tiles.
- **Moving platforms:**
  - `M` moves left and right, `N` up and down. Each travels its row or column until a solid
    tile or a `|` stop marker.
  - It waits 0.8 s at each end. One placed at its far end waits there first, so a boat is
    already coming back when the player arrives.
- **Pestles:** `K` is a pestle on a beam. It pounds on a 2.8 s cycle (wait, drop, rest, rise),
  phase-shifted by column.
- **Chases:** a level's `chase` is a front moving along x (from the left) or y (from below) at a
  set speed. After a death it is pulled back behind the checkpoint.

## Stars and progress

- **Stars:** ★ gate, ★ time ≤ par, ★ every seed.
- **Par times:** 1.6 × the bot's time + 8 s, rounded up. The tests check that each par is at
  least 5 s more than the bot needs.
- **Unlocks:** strictly in order.
- **Saving:** progress keeps the best time, the most stars and seeds, and whether the secret was
  found. Saves are cleaned on load.

## Rendering

- **Canvas:** a 2D canvas at device pixel ratio (capped at 2).
- **View size:** about 640 × 360 world px on landscape screens and at most 560 px tall on
  portrait phones.
- **Drawing:** every frame draws the background layers (parallax 0.12 / 0.3 / 0.55), the
  visible tiles (water first, one rectangle per run), the things, the hero, particles and the
  chase front.
- **Backdrop:** each world has a sun with a bloom, a jagged distant ridge hazed toward the sky
  (the haze fades at both ends), a mid layer (Sa Pa's rice terraces follow the ridge in
  alternating paddy and water, Huế has roofs, the delta has palms), near props and shaded
  clouds. Colours are blended with `mix()`, so theme colours must be `#rrggbb`.
- **Ground:** soil darkens with how far it sits below the surface (up to 8 tiles), edges against
  open air are lit on the left and shaded on the right and underneath, pebbles and flecks come
  from each tile's hash, and the grass lip hangs in scallops with blades. A theme with `brick`
  (Huế) gets joints instead of blades, because red blades read as the cream hazard spikes.
- **Finish:** a contact shadow under the hero that tightens as it lands, round shrinking
  particles, a gentle colour grade per world, slow light shafts from the sun that fade out
  before the ground, and a soft vignette.
- **Title and map:** the title sits on the game's own Sa Pa world scrolling behind a frosted
  card, and each world on the map has a postcard header painted with its own scenery. Both call
  the in-game backdrop and earth drawing, so they cannot drift. Reduced motion gets one still
  frame of the title.
- **Camera:** leads by 0.45 s of velocity and eases toward the hero.
- **Squash and stretch:** squash comes from landing and jumping, stretch from vertical speed.

## The search bot

- **How it searches:**
  - `solve()` runs a weighted best-first search over the real `step()`.
  - Each move holds one of six inputs (left, none or right, with or without jump) for 8–24
    steps. A seventh "wait" move holds nothing for four times as long.
- **Merging states:**
  - States are merged on a coarse grid of position, speed, form, contact, broken blocks and the
    phase of the level's machinery.
  - On chase levels, states are merged by the gap to the front instead of the phase.
- **The guide toward the goal:**
  - A backwards search from the goal over open tiles.
  - Moving up only counts within jump height of something to stand on, or near a lift (drum
    column, updraft, water, a wall top, a platform track, or any wall when sticky rice is in the
    level).
  - Moving sideways in mid-air only counts within 4 tiles of such a place.
- **Saved routes:** `scripts/solve.mjs` tries a few step sizes and weights and saves the first
  route it finds.

## Second pass

- **Floaters** (`src/ui/floaters.js`): a seed shows the running count, a secret, a checkpoint or a new form says so in a short outlined word that rises and fades above the spot.
- **Sparkles as light**: seed, secret, checkpoint, form, pad and finish particles are drawn with `lighter` and a soft halo, and a seed adds a quick bloom.
- **Result card**: filled stars are gold with a glow, the rows slide in one after another, and two or three stars drop confetti (`src/ui/confetti.js`). Reduced motion skips the confetti.
