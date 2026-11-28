// Turkey Escape entrypoint (Node 22, standard library only, erasable TypeScript).
//
// What this program does, in three moves:
//   1. copy game/ — the whole playable game as plain static files (index.html plus its ES
//      modules; nothing fetched from the network) — into the hand-in directory,
//   2. copy screenshots/ — the three JPEG renders the judge looks at — beside it,
//   3. write dossier.json through the vendored make.fun library, so the handed-in bundle
//      carries its own summary of game sources, assets and sizes.
//
// The hand-in directory is /output inside the grader's container. Anywhere else, the
// MAKEFUN_OUTPUT_DIR environment variable stands in for it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The caps below mirror the scorer's own gate: they refuse here exactly what buildDossier
// would refuse there, so a local run is a trustworthy rehearsal of the real check.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const handIn = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(handIn, { recursive: true });
cpSync(join(repo, 'game'), join(handIn, 'game'), { recursive: true });
mkdirSync(join(handIn, 'screenshots'), { recursive: true });
if (existsSync(join(repo, 'screenshots'))) {
  cpSync(join(repo, 'screenshots'), join(handIn, 'screenshots'), { recursive: true });
}

// Same numbers the scorer passes: only text_max_bytes shapes the dossier's bytes; the rest
// exist to reject, here and now, an entry the scorer would reject anyway (screenshot count
// and size, game/ entry count and byte total, longest single path under game/).
writeFileSync(
  join(handIn, 'dossier.json'),
  buildDossier(handIn, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
