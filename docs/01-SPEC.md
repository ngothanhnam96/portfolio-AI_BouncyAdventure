# 01 · Spec

## Goal

An original arcade platformer for the web whose hero is a bouncing ball. It should feel
physical (momentum, bounce, squash), teach new ideas level by level through forms that change
the physics, and carry a Vietnamese journey from Sa Pa to Mũi Cà Mau. It must run on desktop and
phone with no install, and every level must be provably finishable.

## Game loop

1. On the title screen, enter a name (optional) and press **Chơi**.
2. On the map, pick an unlocked level. Each world shows its region, story and five levels.
3. In a level, roll and bounce to the village gate. Collect lotus seeds, find the hidden tò he,
   pick up forms where the level needs them, and touch lanterns to set checkpoints.
4. Falling, spikes, pestles or a chase front send you back to the last checkpoint. The clock
   keeps running.
5. At the gate the result card shows stars, time against par, seeds, the secret and falls.
   Finishing a level unlocks the next.

## Requirements

| # | Requirement |
|---|-------------|
| R1 | Fixed-timestep physics: rolling with momentum, variable-height jump, coyote time, jump buffering, slopes, landing bounce, no tunnelling |
| R2 | At least three forms that change the physics, each introduced by a world |
| R3 | Levels authored as text maps; at least 3 worlds × 4 levels plus a chase level per world |
| R4 | Hazards: spikes, moving platforms, crushers (pestles), wind, water, conveyors |
| R5 | Checkpoints, collectibles, one hidden secret per level, a level timer, 1–3 stars |
| R6 | World map with unlocks; unlimited retries from checkpoints |
| R7 | Parallax backgrounds per world, particles, screen shake (reduced-motion aware), camera look-ahead |
| R8 | Keyboard, touch buttons and gamepads; pause; settings; progress saved |
| R9 | Pure, deterministic rules in `src/core`, tested; every level proven finishable and every secret reachable |
| R10 | No dependencies, no build step; deployable as static files |
| R11 | Original work: no characters, levels or art from an existing game |
