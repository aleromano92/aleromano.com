import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { LANGUAGES, type SupportedLanguage } from '../types/i18n.ts';

export const DECKS_DIR = 'presentations';

const languages = Object.keys(LANGUAGES) as [SupportedLanguage, ...SupportedLanguage[]];

export const deckSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  blogPostSlug: z.string().regex(/^[a-z0-9-]+$/),
  language: z.enum(languages),
});

export type DeckMetadata = z.infer<typeof deckSchema>;

export interface Deck extends DeckMetadata {
  id: string;
  file: string;
}

const HEADMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

export function readHeadmatter(markdown: string): unknown {
  const match = HEADMATTER.exec(markdown);
  return match ? parse(match[1]) : {};
}

export function readDeck(file: string): Deck {
  const metadata = deckSchema.parse(readHeadmatter(readFileSync(file, 'utf-8')));
  return { ...metadata, id: path.basename(file, '.md'), file };
}

export function listDecks(dir: string = DECKS_DIR): Deck[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => readDeck(path.join(dir, name)));
}
