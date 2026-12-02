import type { SupportedLanguage } from '../types/i18n.ts';

export function deckUrl(blogPostSlug: string, language: SupportedLanguage): string {
  const langPrefix = language === 'en' ? '' : `/${language}`;
  return `${langPrefix}/posts/${blogPostSlug}/present/`;
}

export function deckPdfUrl(blogPostSlug: string, language: SupportedLanguage): string {
  return `${deckUrl(blogPostSlug, language)}#/export`;
}
