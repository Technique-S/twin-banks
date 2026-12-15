// The hand-in for Twin Banks: the game is this directory's game/ folder, plain static files
// a desktop browser loads offline (index.html and its ES modules, no library, no network),
// and this program copies game/ and screenshots/ to the output folder and writes dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// Run it with the kit's own node:  node main.ts
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps: only text_max_bytes shapes the bytes, the rest refuse what the scorer would. */
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

/** The rules the dossier reader states, checked here so a bad hand-in fails locally, first. */
function localRefusals(root) {
  const problems = [];
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(gameDir)) return [`game/ is missing (the game is a folder of static files with index.html at its root)`];
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
  if (existsSync(join(gameDir, 'index.html')) && statSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  if (!existsSync(shotsDir)) return [...problems, 'screenshots/ is missing (it holds the PNG or JPEG screenshots, the first by name the cover)'];
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)) {
    problems.push(`screenshots/ has ${shots.length} images (max ${caps.screenshots.max})`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > caps.screenshots.max_bytes) problems.push(`screenshots/${name} is ${bytes} bytes (max ${caps.screenshots.max_bytes})`);
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const problems = localRefusals(out);
if (problems.length > 0) {
  console.error(`main.ts: no dossier.json written: ${problems.length} local problem(s):`);
  for (const line of problems) console.error(`  ${line}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`main.ts: dossier.json written (${statSync(join(out, 'dossier.json')).size} bytes)`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
    process.exitCode = 1;
  }
}