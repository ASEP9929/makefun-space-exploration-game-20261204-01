// VIRELIA BELT SURVEY — main.ts
// Entrypoint (Node 22, standard library only). Copies game/ and screenshots/
// from this repository into MAKEFUN_OUTPUT_DIR (or /output) and writes
// dossier.json with buildDossier from vendor/makefun-game.ts.
// Deterministic: the same inputs always produce the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail fast on a missing game or an out-of-range screenshot set, before
// buildDossier sees the tree.
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing');
}
const shots = readdirSync(join(repoRoot, 'screenshots'))
  .filter((f) => !f.startsWith('.'));
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
const gameFiles = readdirSync(join(outDir, 'game'), { recursive: true });
console.log(`dossier written: ${dossier.length} bytes (${gameFiles.length} game entries, ${shots.length} screenshots)`);
