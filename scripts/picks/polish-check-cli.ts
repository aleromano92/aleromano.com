import { readFile } from 'node:fs/promises';
import { checkPolish, reviewedFileErrors } from './polish-check.ts';

const [beforePath, afterPath] = process.argv.slice(2);
if (beforePath === undefined) {
  console.error('Usage: node scripts/picks/polish-check-cli.ts <issue before polish> [<issue after polish>]');
  process.exit(2);
}

const before = await readFile(beforePath, 'utf8');
const errors = afterPath === undefined ? reviewedFileErrors(before) : checkPolish(before, await readFile(afterPath, 'utf8'));
for (const error of errors) console.error(`::error title=Weekly picks polish::${error}`);
if (errors.length > 0) process.exit(1);
console.log(afterPath === undefined ? `${beforePath} loads.` : `${afterPath}: only the comments changed, and every kept pick has both comments or neither.`);
