# 05 · Deploy

- **GitHub Pages:** `.github/workflows/pages.yml` runs the tests on every push to `main`, then
  publishes `index.html`, `styles.css`, `favicon.svg` and `src/`. In the repository settings, set
  **Settings → Pages → Source** to **GitHub Actions** once.
- **CI:** `.github/workflows/ci.yml` syntax-checks every file and runs the tests on Node 20,
  22 and 24.
- **Local:** `npm start` serves on http://127.0.0.1:5173 (set `PORT` to change it). ES modules
  do not load from `file://`.
- **Jump to a level:** `?level=w2-3` opens a level directly, which is handy for demos. It ignores
  unlocks.
- **Debug:** `?debug` adds `window.__bn` with these hooks:
  - `run` and `progress`
  - `play(id)`
  - `finish()`
  - `teleport(col, row)`
  - `unlockAll()`
  - `freeze(on)`, which stops the loop
  - `step(input, n)`, which steps the run with held keys
- **Storage:** everything is kept in `localStorage` under the `buoinay:` prefix (`progress`,
  `seen-howto`). In a private window or with storage blocked, the game still plays but does not
  save.
