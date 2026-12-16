import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { SupportedLanguage } from '../../types/i18n';
import { awayPage, type AwaySources } from './page.ts';

export const AWAY_LANGUAGES: readonly SupportedLanguage[] = ['en', 'it'];
export const AWAY_DIR = 'nginx/away';
export const AWAY_FONT = 'fraunces.woff2';
export const AWAY_FONT_SOURCE = 'node_modules/@fontsource-variable/fraunces/files/fraunces-latin-opsz-normal.woff2';

function text(root: string, file: string): string {
  return readFileSync(path.join(root, file), 'utf8');
}

export function readAwaySources(root: string): AwaySources {
  return {
    theme: text(root, 'src/styles/theme.css'),
    primitives: text(root, 'src/components/ui/button.css'),
    styles: text(root, 'src/components/away/away.css'),
    mark: text(root, 'src/assets/brand/mark.svg'),
    script: text(root, 'src/scripts/away.ts'),
  };
}

export function awayFiles(root: string): Map<string, Buffer> {
  const sources = readAwaySources(root);
  const pages = AWAY_LANGUAGES.map((language): [string, Buffer] => [`${language}.html`, Buffer.from(awayPage(language, sources))]);
  return new Map([...pages, [AWAY_FONT, readFileSync(path.join(root, AWAY_FONT_SOURCE))]]);
}
