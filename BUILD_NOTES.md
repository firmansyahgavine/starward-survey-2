# Starward Survey — build notes

## The game

Starward Survey is a small, fully offline space exploration game: two files,
zero dependencies, no build step. You fly a lone survey ship across a sector
of nine star systems (a 3x3 grid), charting every world you find. The sector
is generated from an integer seed in the URL (`?seed=`, default 1), so the
same seed always builds the same stars, planets, and hidden caches.

Each system has a named star and 2–4 planets in nine classes — Ocean, Jungle,
Desert, Ice, Volcanic, Barren Rock, Gas Giant, Crystal, and Garden worlds —
each with its own colour, data value, spawn weight, and three hand-written
discovery lines. Gas giants are visibly bigger and sometimes ringed. About
22% of planets hide a fuel cache (+18 fuel) and about 20% hide a radiation
hazard (−9 hull), so scanning is a small gamble every time.

## The loop, win and lose

From the title screen you open the star map, click a system to jump to it
(jumps cost fuel by distance, at least 4), then fly with WASD or the arrow
keys. The star pulls gently and burns your hull up close. Hold E beside an
unscanned planet for 2 seconds to survey it: data goes up by the planet's
class value, the discovery is written to the survey log, and caches or
radiation resolve. Win by surveying every planet in the sector; lose if your
hull reaches zero. Fuel starts at 100 (cap 120), hull at 100.

## R reroll

Pressing R on the title screen reloads the page with a fresh random seed in
the URL, so you can reroll a whole new sector without touching the address
bar. The mode stays on the title screen and the new seed takes effect
immediately.

## Screenshots

Four staged scenes, all at seed 1, taken at 1280x800:

1. `1-title.jpg` — the title screen: big two-line title, ringed planet low in
   the frame, the R hint, and a mid-survey log behind it.
2. `2-map.jpg` — the star map mid-survey: dashed jump lines from the current
   system, jump costs and surveyed counts, five worlds already charted.
3. `3-system.jpg` — the Aelin system with the ship beside the ringed gas
   giant Aelin IV, a scan about two-thirds complete.
4. `4-discovery.jpg` — the same giant surveyed: green ring, SURVEYED label,
   the discovery in the log, data up to 265 and surveyed 6/26.

## Verification performed

- Served with `node serve.ts --port 8093` and captured all four shots with a
  small Puppeteer script of my own. I looked at each image: title shows the
  R hint and seed line, the map shows the mid-survey state with the log,
  the system shot shows the scan arc beside the ringed giant, and the
  discovery shot shows the updated data and surveyed counts. Sizes:
  110,958 / 112,474 / 93,404 / 102,449 bytes — all under the 256 KiB cap.
- Playtest with Puppeteer, seed 1, zero page errors: title mode confirmed;
  R changed the URL seed (to 492452) and stayed on the title; Enter opened
  the map; clicking a neighbouring system entered it and fuel dropped
  (100 → 87); holding ArrowRight moved the ship (x 131.5 → 199.5); M
  returned to the map.
- Dossier: `mkdir -p /tmp/starward-out-3 && MAKEFUN_OUTPUT_DIR=/tmp/starward-out-3
  node main.ts` printed `Dossier written to /tmp/starward-out-3 (4 screenshots)`
  and wrote `dossier.json` (593,421 bytes) with cover 0 and all four images.

## Grader-condition fixes (resubmissions)

The first graded run failed: the scorer runs `node /bot/main.ts` from an
unrelated working directory, and `main.ts` copied `game/` and `screenshots/`
by cwd-relative paths, so the copy died with `ENOENT: lstat 'game'` and the
program exited 1. `main.ts` now resolves both directories from
`MAKEFUN_BOT_DIR`, falling back to the directory containing `main.ts`
itself, and never consults the working directory.

The second graded run failed on a different line of the same function: the
grader's `/output` is a root-owned mount point, and the program opened by
removing the output directory itself — `fs.rmSync('/output', …)` fails
EPERM for the unprivileged grader user and the run exits 1. `/output`
starts empty anyway, so `main.ts` now only ensures the directory exists
and clears the entries inside it, never the directory itself.

A third hardening came out of the same reproduction: the dossier was
written mode 0660 under this machine's umask, and the grader reads the
output back as a different user who needs every file at 0644 and every
directory at 0755. `main.ts` now sets those modes explicitly on everything
it leaves in the output directory instead of trusting the umask or the
copied files' read-only modes.

Both failures were reproduced locally under the grader's own conditions —
only git-tracked files in a bot directory with files 0444 and directories
0555, cwd `/`, the program run as user 65534 against a root-owned 0777
output directory, both env vars set, 10 s timeout — and after the fixes
the run exits 0 in about 0.25 s with the dossier byte-identical to the
local run above (593,421 bytes) and every output mode compliant.
