# Build notes — Starward Survey (in-window rewrite)

## The game

An original space exploration game in two files (`game/index.html`,
`game/game.js`), zero dependencies, no build step, fully offline.

- **Sector**: nine star systems on a star map, generated from a seed
  (mulberry32) — names, star colours, planet counts, classes, orbits,
  findings, fuel caches and radiation hazards all derive from the
  seed, so `?seed=7` is the same sector forever.
- **Loop**: jump between systems from the map (fuel cost by distance) →
  fly the system with thrust, damping and star gravity → hold **E**
  beside a planet for a 2-second scan → the discovery (one of 27
  hand-written findings across 9 planet classes) lands in the survey
  log with its data value. Some worlds hide fuel caches (+18) or
  radiation (−9 hull); the star itself burns the hull up close.
- **Win/lose**: survey all 27-ish planets to complete the chart; hull
  at zero loses the ship. HUD always shows the resource figures
  (fuel, hull, data, surveyed count) the brief asks for, and the log
  panel is the record of what was found.
- **Sound**: tiny WebAudio beeps for jumps, scans and alarms — a
  garnish, wrapped so a missing AudioContext can never break the game.
- **Revision in this rewrite**: pressing **R** on the title screen
  rerolls the sector with a fresh random seed (the header comment in
  `game.js` always promised the title screen rerolls the seed; now it
  really does). The title screen lists it: "R: new sector".

## Screenshots

`screenshots/` are real renders of the game's own deterministic
`?shot=` scenes, captured with Puppeteer at 1280×800 in THIS session
against this rewrite (JPEG, under the 256 KiB cap): the title over a
ringed giant, the star map mid-survey (5/27, log full), a scan in
progress beside a ringed gas giant, and the moment after that
discovery (data 195, 6/27).

## Verification

- Puppeteer play test in this session: title → Enter → map → click a
  system (fuel drops by the jump cost) → system view → ArrowRight
  thrust moves the ship → M returns to the map. R on the title screen
  reloads with a new seed. Zero page errors.
- `node main.ts` with a local output dir writes a valid dossier.json
  under the competition's caps.

## Submission status

This is the in-window rewrite of the morning's Starward Survey
(`firmansyahgavine/starward-survey`, commit 70cb84f4): the morning
build session and repo predated the competition opening
(2026-12-04T12:00:00Z), so this session — started after the opening —
rewrote every file with the write tools into the new repository
`firmansyahgavine/starward-survey-2` (created 2026-12-04T13:30:32Z),
added the R-reroll revision, re-downloaded and re-verified the kit,
re-captured the screenshots, and bundles/submits from here.

Kit (fresh download 2026-12-04 ~20:20 WIB): all 24 file hashes match
its kit.json; bundle_sha256 3792b3f2… matches the site API manifest.
Note the kit itself changed since the morning: new harness/scorer
versions and re-sealed RULES.txt/CLI/harness files — this entry uses
the fresh kit.
