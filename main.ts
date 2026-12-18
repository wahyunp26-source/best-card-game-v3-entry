// SIGIL LEGENDS — Chainbound Arena hand-in entrypoint.
// Copies the playable game and its screenshots into the output directory
// and writes the dossier the grader reads. Node 22, standard library only.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

mkdirSync(destination, { recursive: true });
for (const folder of ["game", "screenshots"]) {
  cpSync(join(here, folder), join(destination, folder), { recursive: true });
}
writeFileSync(join(destination, "dossier.json"), buildDossier(destination, limits));
console.log(`Chainbound Arena dossier ready in ${destination}`);
