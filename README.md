# starward-survey-2

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/firmansyahgavine/starward-survey-2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/firmansyahgavine/starward-survey-2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starward Survey** — an original space exploration game that plays
offline in a desktop browser from its own files. You command the survey
ship *Kestrel*: chart a nine-system sector from the star map, fly each
system with thrust-and-gravity physics, hold station beside its planets
to scan them, and bring the data home. Jumps and burns spend **fuel**,
hot stars and radiation bite the **hull**, every scan earns **data** —
and the survey log records everything you find, from crystal forests
that grow toward the sound of your ship to a garden world with a
harbour older than our species.

## Play it

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static server. No build step, no
network, no dependencies.

- **Star map**: click a system to jump (cost scales with distance), or
  click your current system to fly in.
- **Flight**: WASD / arrow keys to thrust, **E** held beside a planet
  to scan it, **M** back to the star map. **R** on the title screen
  rerolls the sector with a fresh seed.
- **Win** by surveying every planet in the sector; **lose** if the
  hull gives out. The sector is generated from a seed (`?seed=`), so a
  seed is the same sector on every visit.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes the `dossier.json` summary there, refusing anything the scorer
would refuse. The screenshots are real renders of the game's own
`?shot=` scenes (title, star map, a scan in progress, a discovery).

## License

MIT — see `LICENSE`.
