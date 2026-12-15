import { describe, it, expect } from 'vitest';
import { bonusWins, buildTasteHistory, nextIssueNumber, publishedUrls } from './history.ts';
import type { Issue, Pick } from '../../src/utils/picks/schema.ts';

const pick = (slug: string, overrides: Partial<Pick> = {}): Pick => ({
  title: `Title ${slug}`,
  url: `https://example.com/${slug}`,
  source: 'LeadDev',
  keep: true,
  comment: `Draft comment on ${slug}`,
  ...overrides,
});

const issue = (number: number, overrides: Partial<Issue> = {}): Issue => ({
  issue: number,
  from: new Date('2026-11-24'),
  to: new Date('2026-11-30'),
  pubDate: new Date('2026-12-01'),
  mustRead: [],
  niceToRead: [],
  ...overrides,
});

describe('buildTasteHistory', () => {
  const draft = issue(3, {
    mustRead: [pick('kept'), pick('demoted')],
    niceToRead: [pick('dropped')],
    bonus: pick('bonus', { source: 'Anthropic' }),
  });
  const final = issue(3, {
    mustRead: [pick('kept', { comment: 'My own words on kept' })],
    niceToRead: [pick('demoted'), pick('mine', { source: 'Somewhere I read' })],
    bonus: pick('bonus', { source: 'Anthropic' }),
  });

  const [entry] = buildTasteHistory(new Map([['2026-w49', draft]]), new Map([['2026-w49', final]]));

  it('records what was kept, with tier moves and rewritten comments', () => {
    expect(entry.slug).toBe('2026-w49');
    expect(entry.kept).toEqual([
      { pick: pick('kept', { comment: 'My own words on kept' }), draftTier: 'mustRead', finalTier: 'mustRead', draftComment: 'Draft comment on kept' },
      { pick: pick('demoted'), draftTier: 'mustRead', finalTier: 'niceToRead', draftComment: 'Draft comment on demoted' },
      { pick: pick('bonus', { source: 'Anthropic' }), draftTier: 'bonus', finalTier: 'bonus', draftComment: 'Draft comment on bonus' },
    ]);
  });

  it('records what was dropped and what was added by hand', () => {
    expect(entry.dropped).toEqual([{ pick: pick('dropped'), tier: 'niceToRead' }]);
    expect(entry.added).toEqual([{ pick: pick('mine', { source: 'Somewhere I read' }), tier: 'niceToRead' }]);
  });

  it('reads a pick Alessandro marked keep: false as dropped, with his why, and keeps his why on kept picks', () => {
    const reviewed = issue(4, {
      mustRead: [pick('kept', { why: 'Tema del mio blog.' }), pick('dropped', { keep: false, why: 'Troppo basic.' })],
      bonus: pick('bonus', { keep: false }),
    });
    const [review] = buildTasteHistory(
      new Map([['2026-w50', issue(4, { mustRead: [pick('kept'), pick('dropped')], bonus: pick('bonus') })]]),
      new Map([['2026-w50', reviewed]]),
    );
    expect(review.kept.map(({ pick: kept }) => kept.why)).toEqual(['Tema del mio blog.']);
    expect(review.dropped).toEqual([
      { pick: pick('dropped', { keep: false, why: 'Troppo basic.' }), tier: 'mustRead' },
      { pick: pick('bonus', { keep: false }), tier: 'bonus' },
    ]);
    expect(review.added).toEqual([]);
    expect(bonusWins([reviewed])).toEqual([]);
  });

  it('ignores drafts that were never published and keeps only the most recent entries', () => {
    const drafts = new Map([
      ['2026-w47', issue(1, { mustRead: [pick('a')] })],
      ['2026-w48', issue(2, { mustRead: [pick('b')] })],
      ['2026-w49', issue(3, { mustRead: [pick('c')] })],
      ['2026-w50', issue(4, { mustRead: [pick('expired')] })],
    ]);
    const published = new Map([
      ['2026-w47', issue(1, { mustRead: [pick('a')] })],
      ['2026-w48', issue(2, { mustRead: [pick('b')] })],
      ['2026-w49', issue(3, { mustRead: [pick('c')] })],
    ]);
    expect(buildTasteHistory(drafts, published, 2).map((e) => e.slug)).toEqual(['2026-w49', '2026-w48']);
  });

  it('matches picks by canonical URL, so a stripped tracking parameter is not a drop', () => {
    const tracked = issue(1, { mustRead: [pick('x', { url: 'https://example.com/x?utm_source=feed' })] });
    const clean = issue(1, { mustRead: [pick('x', { url: 'https://example.com/x' })] });
    const [result] = buildTasteHistory(new Map([['s', tracked]]), new Map([['s', clean]]));
    expect(result.dropped).toEqual([]);
    expect(result.kept).toHaveLength(1);
  });
});

describe('bonusWins', () => {
  it('counts published bonus picks per source, most frequent first', () => {
    const issues = [
      issue(1, { mustRead: [pick('a')], bonus: pick('b1', { source: 'Simon Willison' }) }),
      issue(2, { mustRead: [pick('a')], bonus: pick('b2', { source: 'Anthropic' }) }),
      issue(3, { mustRead: [pick('a')], bonus: pick('b3', { source: 'Anthropic' }) }),
      issue(4, { mustRead: [pick('a')] }),
    ];
    expect(bonusWins(issues)).toEqual([
      { source: 'Anthropic', wins: 2 },
      { source: 'Simon Willison', wins: 1 },
    ]);
  });
});

describe('nextIssueNumber', () => {
  it('continues after the highest published number, even with gaps', () => {
    expect(nextIssueNumber([issue(1), issue(4), issue(2)])).toBe(5);
    expect(nextIssueNumber([])).toBe(1);
  });
});

describe('publishedUrls', () => {
  it('collects every pick URL across tiers in canonical form', () => {
    const urls = publishedUrls([
      issue(1, { mustRead: [pick('a')], niceToRead: [pick('b', { url: 'https://example.com/b?utm_medium=x' })], bonus: pick('c') }),
    ]);
    expect([...urls].sort()).toEqual(['https://example.com/a', 'https://example.com/b', 'https://example.com/c']);
  });
});
