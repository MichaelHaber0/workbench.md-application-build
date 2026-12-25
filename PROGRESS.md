# Progress

The state of the build for whoever continues it. Results come from `docs/acceptance.json`, which the release check writes.

## Done

- The bench: taking apart and putting back with real blockers, tools, fasteners, a tray, exploded and section views, measuring, aligning.
- Simulation of circuits, motion, heat, light, fluid and logic from the parts on the bench. 70 results against hand calculations, 11 against ngspice.
- 224 parts, 18 devices, 9 lessons, 9 mystery repairs, the part studio, custom behaviour, part packs.
- Saving with backups, recovery after a crash, moving a profile, export to nine formats.
- Import of real products: `docs/IMPORT.md` lists what is complete, partial and not supported.
- Updates: at each start from the GitHub releases page, with a fallback to the version before. Check U01 covers it. `npm run release -- --publish` puts a version there.
- Windows folder and ZIP. A copy without the sandbox line runs through Wine; the unchanged program needs a real Windows computer.
- Wine can hang while the program closes: it asks the graphics process for something after that process has ended. Windows does not ask. The update check (U01) looks inside a program that does not end and accepts only this one cause; it writes a note when that happened (`tests/gates/wine-hang.mjs`).

## Open

- **Not run on a real Windows computer.** `docs/WINDOWS_CHECK.md` says how to do it there, step by step. By hand: start the program, press “Measure” in Settings, and compare with `evidence/release/benchmark.json`.
- **Not run on the target computer** (i7-2600, GT 710). Its speed is unknown.
- Updates are checked by fingerprint over a secure connection to GitHub, not by a signature.
- The program is not signed, so Windows shows a warning at the first start.
- Drivers and screens: high-DPI scaling, a second screen, and real graphics cards are only covered by settings, not by a run.

## How to continue

1. `npm ci`, then `npm run check`.
2. One gate alone: `node scripts/package.mjs linux --no-zip`, then `node tests/gates/run.mjs --only G06`. On a machine without a screen put `xvfb-run -a` in front.
3. The picture review in `evidence/visual/review.json` belongs to one build. After a change to the program, look at new pictures and write it again. The release check refuses an old one.
4. Real imports by hand: `node scripts/run.mjs scripts/import-live.ts`.
