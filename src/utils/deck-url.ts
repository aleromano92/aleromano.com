import type { SupportedLanguage } from '../types/i18n.ts';

export function deckUrl(blogPostSlug: string, language: SupportedLanguage): string {
  const langPrefix = language === 'en' ? '' : `/${language}`;
  return `${langPrefix}/posts/${blogPostSlug}/present/`;
}

const DECK_FOLDER = /\/present\/?$/;

export function postUrlOfDeck(deckBase: string): string | null {
  if (!DECK_FOLDER.test(deckBase)) return null;
  return deckBase.replace(DECK_FOLDER, '') || null;
}
