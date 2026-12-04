import { buildDossier } from "./vendor/makefun-game.ts";
import * as fs from "node:fs";
import * as path from "node:path";

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

async function run(): Promise<void> {
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });
  fs.cpSync("game", path.join(outputDir, "game"), { recursive: true });
  fs.cpSync("screenshots", path.join(outputDir, "screenshots"), { recursive: true });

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

  const shotFiles = fs
    .readdirSync(path.join(outputDir, "screenshots"))
    .filter((f) => /\.(jpe?g|png)$/i.test(f));
  console.log(`Dossier written to ${outputDir} (${shotFiles.length} screenshots)`);
}

run();
