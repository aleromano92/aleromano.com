import { readFile } from 'node:fs/promises';
import { checkPolish } from './polish-check.ts';

const [beforePath, afterPath] = process.argv.slice(2);
if (beforePath === undefined || afterPath === undefined) {
  console.error('Usage: node scripts/picks/polish-check-cli.ts <issue before polish> <issue after polish>');
  process.exit(2);
}

const errors = checkPolish(await readFile(beforePath, 'utf8'), await readFile(afterPath, 'utf8'));
for (const error of errors) console.error(`::error title=Weekly picks polish::${error}`);
if (errors.length > 0) process.exit(1);
console.log(`${afterPath}: only the comments changed, and every pick has its Italian comment.`);
