# starward-survey-2

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/firmansyahgavine/starward-survey-2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/firmansyahgavine/starward-survey-2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starward Survey is a small, fully offline space exploration game. You fly a lone
survey ship across a sector of nine star systems, charting every world you find.
Each sector is generated from a seed, so the same seed always builds the same
stars, planets, and hidden caches — a different seed is a different sky.

Every planet belongs to one of nine classes, from Ocean Worlds to rare Garden
Worlds, each worth survey data. Some worlds hide fuel caches; others hide
radiation. The star itself is dangerous up close, jumps burn fuel by distance,
and your hull is the only thing between you and the dark.

## How to play

```sh
node serve.ts
```

Then open http://localhost:8080 (use `node serve.ts --port 8093` for another port).

- **WASD / arrow keys** — thrust
- **E (hold)** — scan a planet when you are close to it (takes 2 seconds)
- **M** — switch between the star map and the current system
- **Enter / Space / click** — begin from the title screen
- **R** — on the title screen, reroll the sector with a fresh random seed

**Win** by surveying every planet in the sector. **Lose** if your hull reaches
zero. The survey log on the right keeps your discoveries, newest first.

## How to hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies the game and its screenshots into the output directory and writes
`dossier.json` there.

## License

MIT — see [LICENSE](LICENSE).
