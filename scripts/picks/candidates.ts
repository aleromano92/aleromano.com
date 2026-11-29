import { getReadingTime } from '../../src/utils/reading-time.ts';
import { countWords, truncateWords } from './html-text.ts';
import { toIsoDate } from './week.ts';

export const MIN_FULL_TEXT_WORDS = 250;
const EXCERPT_WORDS = 350;

export type Pool = 'subscription' | 'bonus';

export interface HackerNewsSignal {
  points: number;
  discussionUrl: string;
}

export interface RawItem {
  url: string;
  title: string;
  publishedAt: Date | null;
  summary: string;
  text: string;
  readingMinutes: number | null;
  source?: string;
  via?: string;
  hackerNews?: HackerNewsSignal;
}

export interface SourceRef {
  name: string;
  pool: Pool;
  mayBePaywalled?: boolean;
}

export interface Candidate {
  id: string;
  url: string;
  title: string;
  source: string;
  pool: Pool;
  via?: string;
  publishedAt: string | null;
  summary: string;
  excerpt: string;
  wordCount: number;
  readingMinutes: number | null;
  previewOnly: boolean;
  paywalled: boolean;
  alsoIn: string[];
  hackerNews?: HackerNewsSignal;
}

const PAYWALL_MARKERS = [
  /this post is for paid subscribers/i,
  /this post is for paying subscribers/i,
  /keep reading with a \d+-day free trial/i,
  /subscribe to keep reading/i,
  /already a paid subscriber\?/i,
];

export function isPaywalled(text: string): boolean {
  return PAYWALL_MARKERS.some((marker) => marker.test(text));
}

export function toCandidate(item: RawItem, source: SourceRef): Candidate {
  const wordCount = countWords(item.text);
  const previewOnly = wordCount < MIN_FULL_TEXT_WORDS;
  return {
    id: '',
    url: item.url,
    title: item.title,
    source: item.source ?? source.name,
    pool: source.pool,
    via: item.via,
    publishedAt: item.publishedAt === null ? null : toIsoDate(item.publishedAt),
    summary: item.summary,
    excerpt: truncateWords(item.text, EXCERPT_WORDS),
    wordCount,
    readingMinutes: item.readingMinutes ?? (previewOnly ? null : getReadingTime(item.text)),
    previewOnly,
    paywalled: isPaywalled(item.text) || (source.mayBePaywalled === true && previewOnly),
    alsoIn: [],
    hackerNews: item.hackerNews,
  };
}

function preferred(a: Candidate, b: Candidate): Candidate {
  return a.pool === 'bonus' && b.pool === 'subscription' ? b : a;
}

function combine(kept: Candidate, other: Candidate): Candidate {
  const base = preferred(kept, other);
  const extra = base === kept ? other : kept;
  const richest = extra.wordCount > base.wordCount ? extra : base;
  const alsoIn = [...new Set([...base.alsoIn, ...extra.alsoIn, extra.source])].filter((name) => name !== base.source);
  return {
    ...base,
    summary: base.summary || extra.summary,
    excerpt: richest.excerpt,
    wordCount: richest.wordCount,
    readingMinutes: base.readingMinutes ?? extra.readingMinutes,
    previewOnly: richest.previewOnly,
    paywalled: base.paywalled || extra.paywalled,
    alsoIn,
    hackerNews: base.hackerNews ?? extra.hackerNews,
  };
}

export function mergeDuplicates(candidates: readonly Candidate[]): Candidate[] {
  const byUrl = new Map<string, Candidate>();
  for (const candidate of candidates) {
    const existing = byUrl.get(candidate.url);
    byUrl.set(candidate.url, existing === undefined ? candidate : combine(existing, candidate));
  }
  return [...byUrl.values()];
}

export function excludeUrls(candidates: readonly Candidate[], urls: ReadonlySet<string>): Candidate[] {
  return candidates.filter((candidate) => !urls.has(candidate.url));
}

function compareCandidates(a: Candidate, b: Candidate): number {
  if (a.pool !== b.pool) return a.pool === 'subscription' ? -1 : 1;
  if (a.source !== b.source) return a.source.localeCompare(b.source);
  return (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
}

export function assignIds(candidates: readonly Candidate[]): Candidate[] {
  return [...candidates]
    .sort(compareCandidates)
    .map((candidate, index) => ({ ...candidate, id: `C${String(index + 1).padStart(2, '0')}` }));
}
