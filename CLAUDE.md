# Working on Chess With Old Tock

A chess trainer for Colson (a kid), and anyone else, to play on an iPad and a Meta Quest 3S. Served by GitHub Pages at https://hyphen8d.github.io/chess/. The README is the public front page. `docs/GUIDE.md` explains every feature, `docs/DEVELOPING.md` the test links and layout, and `CHANGELOG.md` holds the release notes. Read the README and `docs/DEVELOPING.md` first.

## Ground rules
- **No build step.** Plain static HTML and ES modules. three.js r187 is vendored in `lib/three/` and resolved through the import map in `index.html`.
- **Never write `?v=` numbers** in imports or script tags. The deploy (`.github/workflows/deploy.yml` running `tools/stamp.cjs`) stamps every script with the commit id. Hand-written numbers break this and fail the check.
- **Many threads merge in parallel.** Keep diffs small and local. Put a new feature in its own module and add only short hook calls elsewhere. Don't reformat or reorder code you aren't changing.
- **Saved progress** goes only through `save.js`. Add new keys to `KEYS`. Never rename a `chess:` key or change what an existing key holds: bump `SCHEMA` and add a `MIGRATE` step. Test links must never write saves. Losing Colson's progress is the worst bug we can ship.
- **The address matters.** Saves belong to the web origin `hyphen8d.github.io`, which this site shares with the old one (`/xr/chess/`, now a forwarding page in hyphen8d/xr). A custom domain or another account would start everyone from nothing. The chess tile on the hub there also reads `chess:daily`.
- **Version label** lives only in `version.js`. Bump it only when Matthew names a release.

## Game rules from Matthew (don't undo these)
- Every coach and opponent is a robot. Coach, art and text stay original: this is a public site.
- No camera shake in VR (comfort). Use rumble and visuals instead.
- Bare hands are the main way to play in the headset.
- Button labels are in Title Case.

## Checking your change
1. `python3 -m http.server`, then open http://localhost:8000/ (works without a headset).
2. `node tools/smoke.cjs` (needs Playwright) plays through the game headless. It fails on JS errors, duplicate module loads, hand-written `?v=`, lost saves, or going over the triangle and draw-call budget. The same check runs on every PR, split into the `PARTS` listed in that file: wrap a new block in `if (mine('its name'))` and add it to the lightest part. If your change legitimately needs more triangles, raise `BUDGET` in the same PR and say why in the PR body. The Quest draws every view twice (no multiview), so treat tris as precious.
3. `window.__chess` in the console exposes game state and helpers. Smoke tests rely on it.

## Shipping
- Work on a `claude/...` branch and open a PR against `main`. Matthew merges from a card in the project thread.
- Merging to `main` deploys automatically. Allow about a minute, then reload.
- Describe a new feature in `docs/GUIDE.md`, and a new module or test link in `docs/DEVELOPING.md`. The README only needs a change when something it says or shows is no longer true: it hints at the secret games and never names them. Every change Colson would notice goes in `CHANGELOG.md` (New, Better, Fixed), under the version being built. The What's New card (`NEWS` in `news.js`) stays at about ten short lines a version: reword a line that fits, and add one only for something new to try. The top of that file says how.
