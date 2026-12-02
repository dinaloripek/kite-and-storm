// Hands the Kite & Storm entry in: copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with the
// kit's buildDossier. Paths resolve from this file's own location, never
// from the working directory, so the grader can run it from anywhere.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
// Clear only the output directory's children: the grader mounts /output
// itself, and the mount point must never be removed or recreated.
for (const name of readdirSync(outDir)) {
  rmSync(join(outDir, name), { recursive: true, force: true });
}

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Sanity-check the hand-in before declaring success: the game's entry page
// must be in the output, and the entry count stays under the platform cap.
if (!existsSync(join(outDir, 'game', 'index.html'))) {
  throw new Error('game/index.html missing from output');
}
function countEntries(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += 1;
    if (entry.isDirectory()) n += countEntries(join(dir, entry.name));
  }
  return n;
}
const entries = countEntries(outDir);
if (entries > 1000) {
  throw new Error(`output holds ${entries} entries, over the 1000-entry cap`);
}

console.log(`kite-and-storm: handed in ${entries} entries, dossier.json ${dossier.length} bytes`);
