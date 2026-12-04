import { buildDossier } from "./vendor/makefun-game.ts";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The grader runs this file with an unrelated working directory, so the
// game's files must be found relative to the bot directory (or, failing
// that, relative to this file) — never relative to the process cwd.
const botDir =
  process.env.MAKEFUN_BOT_DIR ??
  path.dirname(fileURLToPath(import.meta.url));

async function run(): Promise<void> {
  // The grader's output directory is a mount point the program may not
  // remove, rename or recreate (rmSync on it fails EPERM and the run exits
  // 1): it starts empty, so just make sure it exists and clear only what
  // is inside it, never the directory itself.
  fs.mkdirSync(outputDir, { recursive: true });
  for (const entry of fs.readdirSync(outputDir)) {
    fs.rmSync(path.join(outputDir, entry), { recursive: true, force: true });
  }
  fs.cpSync(path.join(botDir, "game"), path.join(outputDir, "game"), { recursive: true });
  fs.cpSync(path.join(botDir, "screenshots"), path.join(outputDir, "screenshots"), { recursive: true });

  try {
    const dossier = await buildDossier(outputDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    });
    fs.writeFileSync(path.join(outputDir, "dossier.json"), dossier);
  } catch (err) {
    console.error(`Dossier refused: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  // The grader reads the output back as a different user, and neither the
  // copies' modes (0444 files, 0555 directories, inherited from the
  // read-only bot tree) nor the process umask can be trusted to leave
  // everything world-readable: set the modes the grader asks for — files
  // 0644, directories 0755 — on everything left behind.
  const normalize = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        normalize(p);
        fs.chmodSync(p, 0o755);
      } else {
        fs.chmodSync(p, 0o644);
      }
    }
  };
  normalize(outputDir);

  const shotFiles = fs
    .readdirSync(path.join(outputDir, "screenshots"))
    .filter((f) => /\.(jpe?g|png)$/i.test(f));
  console.log(`Dossier written to ${outputDir} (${shotFiles.length} screenshots)`);
}

run();
