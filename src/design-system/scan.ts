import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { checkAstro, checkCss, checkScript, checkThemeParity, type Violation } from './checker.ts';

export const TOKEN_FILE = 'src/styles/theme.css';

const SCANNED_ROOTS = ['src'];
const SCANNED_FILES = ['presentations/style.css'];
const SKIPPED = [/^src\/content\//, /^src\/mocks\//, /^src\/design-system\//, /\.test\.ts$/, /\.d\.ts$/];

function isScanned(file: string): boolean {
  return /\.(css|astro|ts)$/.test(file) && !SKIPPED.some((pattern) => pattern.test(file));
}

export function scannedFiles(root: string): string[] {
  const walked = SCANNED_ROOTS.flatMap((directory) =>
    readdirSync(path.join(root, directory), { recursive: true, encoding: 'utf8' }).map((entry) =>
      path.posix.join(directory, entry.split(path.sep).join('/')),
    ),
  );
  const single = SCANNED_FILES.filter((file) => existsSync(path.join(root, file)));
  return [...walked, ...single].filter(isScanned).sort();
}

export function checkFile(file: string, source: string): Violation[] {
  if (file === TOKEN_FILE) return checkThemeParity(file, source);
  if (file.endsWith('.css')) return checkCss(file, source);
  if (file.endsWith('.astro')) return checkAstro(file, source);
  return checkScript(file, source);
}

export function scan(root: string): Map<string, Violation[]> {
  const result = new Map<string, Violation[]>();
  for (const file of scannedFiles(root)) {
    const found = checkFile(file, readFileSync(path.join(root, file), 'utf8'));
    if (found.length > 0) result.set(file, found);
  }
  return result;
}
