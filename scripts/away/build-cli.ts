import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AWAY_DIR, awayFiles } from '../../src/components/away/sources.ts';

const root = process.cwd();
mkdirSync(path.join(root, AWAY_DIR), { recursive: true });
for (const [name, content] of awayFiles(root)) {
  writeFileSync(path.join(root, AWAY_DIR, name), content);
  console.log(`${AWAY_DIR}/${name}: ${content.length} bytes`);
}
