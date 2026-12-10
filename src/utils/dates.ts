import type { SupportedLanguage } from '../types/i18n';

const LONG_DATE_LOCALES: Record<SupportedLanguage, string> = { en: 'en-US', it: 'it-IT' };
const PRESENT: Record<SupportedLanguage, string> = { en: 'Present', it: 'Oggi' };
const READING_TIME: Record<SupportedLanguage, string> = { en: 'min read', it: 'min di lettura' };
const MONTH_NAMES = [
  ['january', 'gennaio'],
  ['february', 'febbraio'],
  ['march', 'marzo'],
  ['april', 'aprile'],
  ['may', 'maggio'],
  ['june', 'giugno'],
  ['july', 'luglio'],
  ['august', 'agosto'],
  ['september', 'settembre'],
  ['october', 'ottobre'],
  ['november', 'novembre'],
  ['december', 'dicembre'],
];
const PRESENT_WORDS = ['present', 'presente', 'oggi', 'now', 'current'];

export function formatLongDate(date: Date, language: SupportedLanguage): string {
  return new Intl.DateTimeFormat(LONG_DATE_LOCALES[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatReadingTime(minutes: number, language: SupportedLanguage): string {
  return `${minutes} ${READING_TIME[language]}`;
}

function monthIndex(name: string): number {
  return MONTH_NAMES.findIndex((names) => names.includes(name.toLowerCase()));
}

function shortMonth(year: number, month: number, language: SupportedLanguage): string {
  const label = new Intl.DateTimeFormat(LONG_DATE_LOCALES[language], { month: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month, 1)),
  );
  return `${label.replace(/\.$/, '')} ${year}`;
}

function formatPoint(text: string, language: SupportedLanguage): string {
  if (PRESENT_WORDS.includes(text.toLowerCase())) return PRESENT[language];
  const numeric = /^(\d{4})[/-](\d{1,2})$/.exec(text);
  if (numeric) return shortMonth(Number(numeric[1]), Number(numeric[2]) - 1, language);
  const named = /^(\p{L}+) (\d{4})$/u.exec(text);
  if (named && monthIndex(named[1]) !== -1) return shortMonth(Number(named[2]), monthIndex(named[1]), language);
  return text;
}

export function formatPeriod(text: string, language: SupportedLanguage): string {
  return text
    .trim()
    .split(/\s+[-–—]\s+/)
    .map((point) => formatPoint(point.trim(), language))
    .join(' – ');
}
