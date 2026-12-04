// Starward Survey — the hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/: plain files a desktop
// browser opens offline, no build step and no network. This program
// delivers it the way the make.fun grader expects: it copies game/ and
// screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR, or /output
// inside the grader) and writes dossier.json there with the vendored
// make.fun library, so the judge reads the same summary a local run
// prints here.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play it first if you like: `node serve.ts`, then http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition, mirrored so a local run refuses
// exactly what the grader would refuse: at most 4 screenshots of 256 KiB,
// a game tree of at most 993 entries and 48 MiB, no path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(`main.ts: dossier.json written to ${out} — game/ copied, ${shots.length} screenshots (${shots.join(', ')})`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from the entrant, so this local message
  // is the one chance to read the refusal before submitting.
  console.error(`main.ts: no dossier.json written — the entry breaks a rule: ${err.message}`);
  process.exitCode = 1;
}
