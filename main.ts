// Ember Ledger — hand-in program for make.fun's roguelike deckbuilder bounty.
//
// The playable entry is the static site in game/: 90 cards, 48 foes, 42 relics,
// 3 heroes and 3 acts of branching maps, drawn on canvas with WebAudio sound
// and no library or network request anywhere. This file is only the courier:
// it copies game/ and screenshots/ into the output folder and asks the
// vendored make.fun library to summarise them into dossier.json, which is
// what the judge reads beside the screenshots.
//
// Local check (stands in for the grader's /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it with: node serve.ts   (then open the printed address in Chrome)
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Ship the game and its four screenshots byte for byte as they sit in the repo.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The scorer's ceilings: the dossier text budget shapes the summary, and the
// rest refuse anything the scorer itself would refuse (a fifth screenshot, an
// image over 256 KiB, an oversized game tree).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`dossier.json written (${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader hides run output, so say plainly here why no dossier was made.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
