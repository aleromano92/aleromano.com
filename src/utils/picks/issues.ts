import type { SupportedLanguage } from '../../types/i18n';
import { getLocalizedPathname } from '../i18n';
import type { Pick as IssuePick } from './schema';
import type { PicksTranslations } from './translations';

const PICKS_PATH = '/picks';

const DATE_LOCALES: Record<SupportedLanguage, string> = { en: 'en-GB', it: 'it-IT' };

export function getPicksIndexUrl(language: SupportedLanguage): string {
  return getLocalizedPathname(PICKS_PATH, language);
}

export function getIssueUrl(slug: string, language: SupportedLanguage): string {
  return getLocalizedPathname(`${PICKS_PATH}/${slug}`, language);
}

export function formatIssueRange(from: Date, to: Date, language: SupportedLanguage): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[language], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .formatRange(from, to)
    .replace(/\s*–\s*/, ' – ');
}

export function formatIssueDays(from: Date, to: Date, language: SupportedLanguage): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[language], {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
    .formatRange(from, to)
    .replace(/\s*–\s*/, ' – ');
}

export function issueTitle(issueNumber: number): string {
  return `Weekly Picks #${issueNumber}`;
}

export function sortNewestFirst<T extends { data: { issue: number } }>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => b.data.issue - a.data.issue);
}

export function pickCredits(pick: IssuePick, t: Pick<PicksTranslations, 'via' | 'paywalled'>): string {
  const credits = [pick.source];
  if (pick.via) credits.push(`${t.via} ${pick.via}`);
  if (pick.paywalled) credits.push(t.paywalled);
  return credits.join(' · ');
}

export function pickComment(pick: IssuePick, language: SupportedLanguage): { text: string; lang: SupportedLanguage } {
  if (language === 'it' && pick.commentIt) return { text: pick.commentIt, lang: 'it' };
  return { text: pick.comment, lang: 'en' };
}
