import { describe, it, expect } from 'vitest';
import { issueSchema, pickSchema, MAX_PICKS_PER_TIER } from './schema';

const pick = (n: number) => ({
  title: `Article ${n}`,
  url: `https://example.com/article-${n}`,
  source: 'The Pragmatic Engineer',
  comment: 'Worth your time.',
});

const issue = (overrides: Record<string, unknown> = {}) => ({
  issue: 1,
  from: '2026-11-24',
  to: '2026-11-30',
  pubDate: '2026-12-01',
  mustRead: [pick(1)],
  ...overrides,
});

describe('pickSchema', () => {
  it('accepts plain http links as well as https', () => {
    expect(pickSchema.safeParse({ ...pick(1), url: 'http://charity.wtf/2026/10/08/post/' }).success).toBe(true);
  });

  it('trims surrounding whitespace from text fields', () => {
    expect(pickSchema.parse({ ...pick(1), title: '  Spaced  ', comment: '\nLine.\n' })).toMatchObject({
      title: 'Spaced',
      comment: 'Line.',
    });
  });

  it('accepts a minimal pick and the optional via / paywalled / commentIt fields', () => {
    expect(pickSchema.safeParse(pick(1)).success).toBe(true);
    expect(pickSchema.safeParse({ ...pick(1), via: 'Software Lead Weekly', paywalled: true }).success).toBe(true);
    expect(pickSchema.safeParse({ ...pick(1), commentIt: 'Vale il tuo tempo.' }).success).toBe(true);
  });

  it.each(['javascript:alert(1)', 'ftp://example.com/file', 'not a url', 'data:text/html,hi', 'xhttps://example.com/a', 'httpx://example.com/a'])(
    'rejects the non-http url %s',
    (url) => {
      expect(pickSchema.safeParse({ ...pick(1), url }).success).toBe(false);
    },
  );

  it.each(['title', 'url', 'source', 'comment'])('requires %s', (field) => {
    const { [field as keyof ReturnType<typeof pick>]: _, ...rest } = pick(1);
    expect(pickSchema.safeParse(rest).success).toBe(false);
  });

  it('rejects blank text fields', () => {
    expect(pickSchema.safeParse({ ...pick(1), comment: '   ' }).success).toBe(false);
    expect(pickSchema.safeParse({ ...pick(1), title: '' }).success).toBe(false);
    expect(pickSchema.safeParse({ ...pick(1), via: ' ' }).success).toBe(false);
    expect(pickSchema.safeParse({ ...pick(1), commentIt: ' ' }).success).toBe(false);
  });

  it('rejects unknown fields, so private notes cannot leak into the public issue', () => {
    expect(pickSchema.safeParse({ ...pick(1), summary: 'private note' }).success).toBe(false);
  });
});

describe('issueSchema', () => {
  it('parses dates and defaults the empty tiers', () => {
    const parsed = issueSchema.parse(issue());
    expect(parsed.from).toEqual(new Date('2026-11-24'));
    expect(parsed.to).toEqual(new Date('2026-11-30'));
    expect(parsed.pubDate).toEqual(new Date('2026-12-01'));
    expect(parsed.niceToRead).toEqual([]);
    expect(parsed.bonus).toBeUndefined();
  });

  it('accepts Date objects, as the YAML content loader produces them', () => {
    const parsed = issueSchema.parse(issue({ from: new Date('2026-11-24'), to: new Date('2026-11-30') }));
    expect(parsed.to).toEqual(new Date('2026-11-30'));
  });

  it(`caps every tier at ${MAX_PICKS_PER_TIER} picks`, () => {
    const full = Array.from({ length: MAX_PICKS_PER_TIER }, (_, i) => pick(i));
    const tooMany = Array.from({ length: MAX_PICKS_PER_TIER + 1 }, (_, i) => pick(i));
    expect(issueSchema.safeParse(issue({ mustRead: full, niceToRead: full })).success).toBe(true);
    expect(issueSchema.safeParse(issue({ mustRead: tooMany })).success).toBe(false);
    expect(issueSchema.safeParse(issue({ niceToRead: tooMany })).success).toBe(false);
  });

  it('allows a single bonus pick, not a list', () => {
    expect(issueSchema.safeParse(issue({ bonus: pick(9) })).success).toBe(true);
    expect(issueSchema.safeParse(issue({ bonus: [pick(9)] })).success).toBe(false);
  });

  it('needs at least one pick in some tier', () => {
    expect(issueSchema.safeParse(issue({ mustRead: [] })).success).toBe(false);
    expect(issueSchema.safeParse(issue({ mustRead: [], bonus: pick(9) })).success).toBe(true);
    expect(issueSchema.safeParse(issue({ mustRead: [], niceToRead: [pick(2)] })).success).toBe(true);
  });

  it('rejects a range that ends before it starts, pointing at `from`', () => {
    const result = issueSchema.safeParse(issue({ from: '2026-12-01', to: '2026-11-30' }));
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ['from'], message: '`from` must not be after `to`' }),
    ]);
    expect(issueSchema.safeParse(issue({ from: '2026-11-30', to: '2026-11-30' })).success).toBe(true);
  });

  it('explains why an issue without picks is rejected', () => {
    const result = issueSchema.safeParse(issue({ mustRead: [] }));
    expect(result.error?.issues).toEqual([expect.objectContaining({ message: 'an issue needs at least one pick' })]);
  });

  it('defaults a missing mustRead tier to empty', () => {
    const { mustRead: _, ...withoutMustRead } = issue({ niceToRead: [pick(2)] });
    expect(issueSchema.parse(withoutMustRead).mustRead).toEqual([]);
  });

  it('requires a positive integer issue number', () => {
    expect(issueSchema.safeParse(issue({ issue: 0 })).success).toBe(false);
    expect(issueSchema.safeParse(issue({ issue: 1.5 })).success).toBe(false);
  });

  it('rejects unknown top-level fields', () => {
    expect(issueSchema.safeParse(issue({ notes: 'x' })).success).toBe(false);
  });
});
