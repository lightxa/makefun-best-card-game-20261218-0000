// Galehaven hand-in program (Node 22+, standard library only).
//
// The game itself is the static site under game/: index.html plus ES modules in
// game/src/, drawn entirely in code, playable offline in desktop Chrome with
// keyboard and mouse. This program hands it in: it copies game/ and
// screenshots/ from beside this file into the output directory (/output in
// the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json there
// with buildDossier from the kit's vendored library, unchanged.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play:   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy one repository folder into the output, creating the output first. */
function copyIntoOutput(folderName: string): void {
  const source = join(repoRoot, folderName);
  if (!existsSync(source)) {
    throw new Error(`missing ${folderName}/ beside main.ts; the entry cannot be handed in`);
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(source, join(outputDir, folderName), { recursive: true });
}

copyIntoOutput('game');
copyIntoOutput('screenshots');

// The gate's caps, mirrored so a local run refuses exactly what the sealed
// scorer would refuse: at most 4 screenshots of 256 KiB, a game tree of at
// most 993 entries and 48 MiB, paths of at most 1000 bytes, and a dossier
// source text capped at 160 KiB.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, gateCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Galehaven handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`dossier refused: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
