import path from 'node:path';
import { deckUrl } from '../../src/utils/deck-url.ts';
import type { Deck } from '../../src/utils/decks.ts';

export const CLIENT_DIR = path.join('dist', 'client');

export const HOSTING_LEFTOVERS = ['_redirects', '404.html'];

export function deckOutDir(deck: Pick<Deck, 'blogPostSlug' | 'language'>, clientDir: string): string {
  return path.resolve(clientDir, `.${deckUrl(deck.blogPostSlug, deck.language)}`);
}

export function slidevBuildArgs(deck: Pick<Deck, 'file' | 'blogPostSlug' | 'language'>, clientDir: string): string[] {
  return ['build', deck.file, '--base', deckUrl(deck.blogPostSlug, deck.language), '--out', deckOutDir(deck, clientDir)];
}
