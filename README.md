# 🟢 Bưởi Nảy — Bouncy Adventure

A bouncing-ball platformer for the browser, set across Việt Nam. Bé Bưởi, a little pomelo,
falls off a market cart in Sa Pa. Grandma's Tết fruit tray (mâm ngũ quả) in Cà Mau is missing
exactly one pomelo, so Bưởi bounces home: across the rice terraces of the north, the old
towns and mountain passes of the centre, and the rivers of the Mekong Delta.

Zero dependencies, no build step, no image or audio files. Every tile, background, character
and effect is drawn on a canvas from code, and every sound is synthesised with WebAudio.

## The journey

| World | Levels | Teaches | Chase level |
|-------|--------|---------|-------------|
| 🏔 Sa Pa Mù Sương (Miền Bắc) | Bản Cát Cát, Ruộng Bậc Thang, Đèo Ô Quy Hồ, Rừng Trúc | Rolling, slopes, paddies, bamboo rafts, wind and updrafts, **Bưởi Bóng**, drums | ⚡ Đá Lở Fansipan: outrun a landslide |
| 🏯 Miền Trung Nắng Gió | Phố Cổ Hội An, Kinh Thành Huế, Làng Gạo Mỹ Lợi, Đèo Hải Vân | Rooftops, river boats, **Bưởi Đá**, cracked floors, rice pestles, conveyors, headwinds | ⚡ Lũ Bùn Sông Hương: climb ahead of a rising mud flood |
| 🌴 Miền Tây Sông Nước | Chợ Nổi Cái Răng, Vườn Dừa Bến Tre, Rừng Tràm U Minh, Kênh Rạch Cần Thơ | Docking boats over floating spikes, **Bưởi Xôi**, deep water | ⚡ Triều Cường Mũi Cà Mau: race the tide to grandma's house |

15 levels. Each has lotus seeds to collect, a par time, checkpoints, and one hidden clay toy
(tò he) behind a fake wall, under a false floor or on top of the tallest palm.

## Features

- **A ball that feels like a ball.**
  - Fixed 120 Hz physics. The hero rolls with momentum and rolls downhill by itself.
  - It bounces when it lands hard.
  - Hold to jump higher. Jumps still work just after leaving a ledge (coyote time), and a
    press just before landing is remembered (jump buffering).
  - Squash-and-stretch.
- **Forms that change the physics:**

  | Form | Pickup | How it plays |
  |------|--------|--------------|
  | 🪨 Bưởi Đá | a pebble | Heavy. Sinks in water, smashes cracked blocks by landing on them, ignores wind. |
  | 🎈 Bưởi Bóng | a balloon | Light. Floats down slowly, shoots up in water, rides the wind across chasms. |
  | 🍙 Bưởi Xôi | sticky rice | Clings to walls. Hold toward a wall to climb, let go to slide, jump to leap off. |
  | 🥥 Normal | well water | Washes Bưởi back to an ordinary pomelo, which floats. |

- **Hazards and machinery:**
  - Bamboo spikes, rice pestles (chày giã gạo) that pound in rhythm, conveyors.
  - Wind, updrafts, water, one-way bamboo ledges, fake walls.
  - Bronze drums (trống đồng) that launch you, and moving rafts and boats that wait at each end.
- **Three chases:** a landslide, a rising mud flood (a vertical climb) and the tide.
- **Stars:** ★ for reaching the gate, ★ for beating par, ★ for every lotus seed. The tò he is a
  separate collectible.
- **Map and progress:**
  - Levels unlock in order.
  - Best time, stars, seeds and secrets are saved in `localStorage`.
  - Titles grow with your stars, from Quả Bưởi Non to Bưởi Huyền Thoại.
- **Feel:**
  - Parallax backgrounds for each region: misty mountains and terraces, old-town roofs and
    lanterns, coconut palms.
  - The camera looks ahead in the direction you are moving.
  - Particles.
  - Screen shake, which turns off with the setting or the OS reduced-motion preference.
- **Controls:**
  - Arrow keys or WASD, with Space, ↑, W, Z or K to jump.
  - ↓ drops through a ledge.
  - On-screen buttons on touch screens, and gamepads.
  - P or Esc pauses. Settings cover sound, shake and touch buttons.

## Run it

```bash
npm start       # http://127.0.0.1:5173
npm test        # 40 tests, about half a second, no dependencies
npm run solve   # re-find the bot routes after changing physics or a map (a minute or two)
```

## What the tests prove

- **Every level can be finished, and every secret reached.**
  - A search bot (`tests/support/solver.js`) explores the real physics. Its routes are saved in
    `tests/fixtures/solutions.json`.
  - The tests replay each route and check that it reaches the gate without dying, and inside par
    with room to spare.
  - They replay the secret routes too, and run the bot live on the first level.
- **Physics:**
  - Standing still is stable, and running speed is capped.
  - Full and tapped jump heights.
  - Coyote time and jump buffering, both inside and outside their windows.
  - Slopes, both climbing them and rolling down.
  - One-way ledges and dropping through them.
  - No tunnelling: even at absurd speeds the hero stops on a one-tile floor or wall, and the
    fastest real move per step is smaller than the hero.
- **Forms:**
  - Floating, sinking and rising in water, and fall speeds.
  - Wind strength per form, and a headwind only Bưởi Đá can walk into.
  - Climbing walls, and smashing cracked blocks.
  - Pickups and the well, drum heights per form, conveyors.
- **Hazards:**
  - Spikes, falling out of the level, and pestles: up is safe, down is deadly.
  - Moving platforms carry you and wait at each end.
  - Checkpoints restore your position and form.
  - Chase fronts kill on contact and pull back after a respawn.
- **Rules and saving:**
  - Star thresholds, including exactly par.
  - Best results only improve, and nothing is mutated in place.
  - Strict unlock order, a save round-trip, and cleaning of junk saves.
- **Determinism:** the same random input sequence gives an identical run on every level, cloned
  runs are independent, and the seeded scenery is stable.
- **Safety:** the player's name only reaches the page through `esc()`.

## Docs

| | |
|---|---|
| [01-SPEC](docs/01-SPEC.md) | Goal, game loop, requirements |
| [02-DESIGN](docs/02-DESIGN.md) | Physics, forms, level format, rendering, the bot |
| [03-TASKS](docs/03-TASKS.md) | What was built, what comes next |
| [04-TESTING](docs/04-TESTING.md) | Test suites, the saved routes, the browser check |
| [05-DEPLOY](docs/05-DEPLOY.md) | GitHub Pages, debug hooks, storage |
| [Script.md](Script.md) | How to present the game to a client |

## Licence

MIT — see [LICENSE](LICENSE).
