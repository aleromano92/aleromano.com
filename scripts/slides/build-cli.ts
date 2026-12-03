import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { listDecks } from '../../src/utils/decks.ts';
import { CLIENT_DIR, deckOutDir, HOSTING_LEFTOVERS, slidevBuildArgs } from './build.ts';

const slidev = path.join('node_modules', '.bin', 'slidev');

for (const deck of listDecks()) {
  const outDir = deckOutDir(deck, CLIENT_DIR);
  console.log(`\nBuilding deck ${deck.id} → ${path.relative(process.cwd(), outDir)}`);
  execFileSync(slidev, slidevBuildArgs(deck, CLIENT_DIR), { stdio: 'inherit' });
  for (const leftover of HOSTING_LEFTOVERS) rmSync(path.join(outDir, leftover), { force: true });
}
