# 03 · Tasks

## Done

- [x] Fixed-timestep ball physics: momentum, slopes, bounce, variable jump, coyote time, buffering
- [x] Collision without tunnelling, including one-way ledges and slope tops
- [x] Four forms: Bưởi, Bưởi Đá, Bưởi Bóng, Bưởi Xôi; pickups and the well
- [x] Hazards and machinery: spikes, pestles, conveyors, wind, updrafts, water, drums, fake walls, cracked blocks
- [x] Moving platforms that wait at each end; chase fronts along x and y
- [x] 15 levels in 3 worlds, each with seeds, a par time and a hidden tò he
- [x] Checkpoints, respawn, stars, map with unlocks, saved progress and settings
- [x] Canvas rendering: parallax per world, themed tiles, animated objects, particles, camera, shake
- [x] Keyboard, touch buttons, gamepads; pause, settings, how-to; phone layout
- [x] Synthesised sound effects
- [x] Search bot and saved routes proving every exit and secret; 40 tests
- [x] CI and GitHub Pages workflows

## Next

- [ ] Playtesting with people to tune par times and the hardest jumps (both are set from the bot today)
- [ ] Music: a short synthesised loop for each world
- [ ] A ghost of your best run, replayed from recorded inputs (the rules are already deterministic)
- [ ] Save the run in progress so a reload resumes the level
- [ ] A level editor page that writes the text map format
- [ ] Optional cookie-free analytics (level start, finish, deaths per level)
