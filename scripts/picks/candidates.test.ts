import { describe, it, expect } from 'vitest';
import { assignIds, excludeUrls, isPaywalled, mergeDuplicates, toCandidate, MIN_FULL_TEXT_WORDS } from './candidates.ts';
import type { RawItem } from './candidates.ts';

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');

const raw = (overrides: Partial<RawItem> = {}): RawItem => ({
  url: 'https://example.com/a',
  title: 'A title',
  publishedAt: new Date('2026-11-25T10:00:00Z'),
  summary: 'Short summary',
  text: words(800),
  readingMinutes: null,
  ...overrides,
});

const subscription = { name: 'LeadDev', pool: 'subscription' as const };
const bonus = { name: 'Hacker News', pool: 'bonus' as const };

describe('toCandidate', () => {
  it('keeps a bounded excerpt, the full word count and an estimated reading time', () => {
    const candidate = toCandidate(raw(), subscription);
    expect(candidate.excerpt.split(' ').length).toBeLessThanOrEqual(351);
    expect(candidate.wordCount).toBe(800);
    expect(candidate.readingMinutes).toBe(5);
    expect(candidate.previewOnly).toBe(false);
    expect(candidate.publishedAt).toBe('2026-11-25');
    expect(candidate.source).toBe('LeadDev');
    expect(candidate.pool).toBe('subscription');
  });

  it(`marks text under ${MIN_FULL_TEXT_WORDS} words as preview only, without guessing a reading time`, () => {
    const candidate = toCandidate(raw({ text: words(40) }), subscription);
    expect(candidate.previewOnly).toBe(true);
    expect(candidate.readingMinutes).toBeNull();
  });

  it('trusts a reading time the source states', () => {
    expect(toCandidate(raw({ text: '', readingMinutes: 4 }), subscription).readingMinutes).toBe(4);
  });

  it('lets an item name its own source, e.g. the site behind an aggregator link', () => {
    const candidate = toCandidate(raw({ source: 'seangoedecke.com', via: 'Software Lead Weekly' }), subscription);
    expect(candidate.source).toBe('seangoedecke.com');
    expect(candidate.via).toBe('Software Lead Weekly');
  });

  it('flags paywalled posts from the paywall wording or from a preview on a paid source', () => {
    expect(toCandidate(raw({ text: `${words(300)} This post is for paid subscribers` }), subscription).paywalled).toBe(true);
    expect(toCandidate(raw({ text: words(40) }), { ...subscription, mayBePaywalled: true }).paywalled).toBe(true);
    expect(toCandidate(raw({ text: words(800) }), { ...subscription, mayBePaywalled: true }).paywalled).toBe(false);
    expect(toCandidate(raw({ text: words(40) }), subscription).paywalled).toBe(false);
  });

  it('leaves the date unknown when the source has none', () => {
    expect(toCandidate(raw({ publishedAt: null }), subscription).publishedAt).toBeNull();
  });
});

describe('isPaywalled', () => {
  it.each([
    'Keep reading with a 7-day free trial',
    'This post is for paying subscribers',
    'Subscribe to keep reading',
    'Already a paid subscriber? Sign in',
  ])('recognises "%s"', (marker) => {
    expect(isPaywalled(`intro ${marker} outro`)).toBe(true);
  });

  it('does not flag ordinary text', () => {
    expect(isPaywalled('We discuss subscriptions and pricing.')).toBe(false);
  });
});

describe('mergeDuplicates', () => {
  it('collapses the same URL into one candidate, preferring the subscription over the bonus pool', () => {
    const fromHn = toCandidate(raw({ via: 'Hacker News', hackerNews: { points: 900, discussionUrl: 'https://news.ycombinator.com/item?id=1' } }), bonus);
    const fromLeadDev = toCandidate(raw({ text: words(40) }), subscription);
    const [merged, ...rest] = mergeDuplicates([fromHn, fromLeadDev]);
    expect(rest).toEqual([]);
    expect(merged.pool).toBe('subscription');
    expect(merged.source).toBe('LeadDev');
    expect(merged.hackerNews?.points).toBe(900);
    expect(merged.alsoIn).toEqual(['Hacker News']);
  });

  it('keeps the richest text among the duplicates', () => {
    const preview = toCandidate(raw({ text: words(40) }), subscription);
    const full = toCandidate(raw({ text: words(900) }), { name: 'Software Lead Weekly', pool: 'subscription' });
    const [merged] = mergeDuplicates([preview, full]);
    expect(merged.source).toBe('LeadDev');
    expect(merged.wordCount).toBe(900);
    expect(merged.previewOnly).toBe(false);
    expect(merged.alsoIn).toEqual(['Software Lead Weekly']);
  });

  it('keeps distinct URLs apart and in order', () => {
    const a = toCandidate(raw({ url: 'https://a.com/1' }), subscription);
    const b = toCandidate(raw({ url: 'https://b.com/2' }), subscription);
    expect(mergeDuplicates([a, b]).map((c) => c.url)).toEqual(['https://a.com/1', 'https://b.com/2']);
  });

  it('fills an empty summary from a duplicate', () => {
    const empty = toCandidate(raw({ summary: '' }), subscription);
    const withSummary = toCandidate(raw({ summary: 'Oren says read it' }), { name: 'Software Lead Weekly', pool: 'subscription' });
    expect(mergeDuplicates([empty, withSummary])[0].summary).toBe('Oren says read it');
  });
});

describe('excludeUrls', () => {
  it('drops candidates already picked in a published issue', () => {
    const a = toCandidate(raw({ url: 'https://a.com/1' }), subscription);
    const b = toCandidate(raw({ url: 'https://b.com/2' }), subscription);
    expect(excludeUrls([a, b], new Set(['https://a.com/1'])).map((c) => c.url)).toEqual(['https://b.com/2']);
  });
});

describe('assignIds', () => {
  it('lists subscriptions before the bonus pool, newest first within a source, and numbers them', () => {
    const old = toCandidate(raw({ url: 'https://a.com/old', publishedAt: new Date('2026-11-24') }), subscription);
    const fresh = toCandidate(raw({ url: 'https://a.com/new', publishedAt: new Date('2026-11-29') }), subscription);
    const hn = toCandidate(raw({ url: 'https://hn.com/x' }), bonus);
    const undated = toCandidate(raw({ url: 'https://a.com/undated', publishedAt: null }), subscription);
    const ordered = assignIds([hn, old, undated, fresh]);
    expect(ordered.map((c) => [c.id, c.url])).toEqual([
      ['C01', 'https://a.com/new'],
      ['C02', 'https://a.com/old'],
      ['C03', 'https://a.com/undated'],
      ['C04', 'https://hn.com/x'],
    ]);
  });
});
