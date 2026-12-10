import { describe, it, expect } from 'vitest';
import { formatIssueDays, formatIssueRange, getIssueUrl, getPicksIndexUrl, pickComment, pickCredits, sortNewestFirst, issueTitle } from './issues';

describe('picks URLs', () => {
  it('keeps English at the root and prefixes Italian', () => {
    expect(getPicksIndexUrl('en')).toBe('/picks');
    expect(getPicksIndexUrl('it')).toBe('/it/picks');
    expect(getIssueUrl('2026-w49', 'en')).toBe('/picks/2026-w49');
    expect(getIssueUrl('2026-w49', 'it')).toBe('/it/picks/2026-w49');
  });
});

describe('formatIssueRange', () => {
  const nov24 = new Date('2026-11-24');
  const nov30 = new Date('2026-11-30');

  it('collapses a same-month range per locale', () => {
    expect(formatIssueRange(nov24, nov30, 'en')).toMatch(/^24\s*–\s*30 Nov 2026$/);
    expect(formatIssueRange(nov24, nov30, 'it')).toMatch(/^24\s*–\s*30 nov 2026$/);
  });

  it('spells out both months across a month boundary', () => {
    expect(formatIssueRange(nov24, new Date('2026-12-01'), 'en')).toMatch(/^24 Nov\s*–\s*1 Dec 2026$/);
  });

  it('reads dates in UTC so a range never shifts by a day', () => {
    expect(formatIssueRange(new Date('2026-11-24T23:30:00Z'), new Date('2026-11-30T00:10:00Z'), 'en')).toMatch(
      /^24\s*–\s*30 Nov 2026$/,
    );
  });
});

describe('issueTitle', () => {
  it('numbers the issue', () => {
    expect(issueTitle(7)).toBe('Weekly Picks #7');
  });
});

describe('sortNewestFirst', () => {
  it('orders by issue number, newest first, without mutating the input', () => {
    const entries = [{ data: { issue: 1 } }, { data: { issue: 3 } }, { data: { issue: 2 } }];
    expect(sortNewestFirst(entries).map((e) => e.data.issue)).toEqual([3, 2, 1]);
    expect(entries.map((e) => e.data.issue)).toEqual([1, 3, 2]);
  });
});

describe('pickCredits', () => {
  const t = { via: 'via', paywalled: 'Paywalled' };
  const pick = { title: 'T', url: 'https://a.com', source: 'LeadDev', comment: 'c' };

  it('names the source alone by default', () => {
    expect(pickCredits(pick, t)).toBe('LeadDev');
  });

  it('adds the aggregator and the paywall flag in order', () => {
    expect(pickCredits({ ...pick, via: 'Software Lead Weekly', paywalled: true }, t)).toBe(
      'LeadDev · via Software Lead Weekly · Paywalled',
    );
  });

  it('omits the paywall flag when explicitly false', () => {
    expect(pickCredits({ ...pick, paywalled: false }, t)).toBe('LeadDev');
  });
});

describe('pickComment', () => {
  const pick = { title: 'T', url: 'https://a.com', source: 'LeadDev', comment: 'Worth it.', commentIt: 'Ne vale la pena.' };

  it('gives English readers the English comment', () => {
    expect(pickComment(pick, 'en')).toEqual({ text: 'Worth it.', lang: 'en' });
  });

  it('gives Italian readers the Italian comment', () => {
    expect(pickComment(pick, 'it')).toEqual({ text: 'Ne vale la pena.', lang: 'it' });
  });

  it('falls back to English, marked as English, when a pick has no Italian comment', () => {
    const { commentIt: _, ...englishOnly } = pick;
    expect(pickComment(englishOnly, 'it')).toEqual({ text: 'Worth it.', lang: 'en' });
  });
});

describe('formatIssueDays', () => {
  it('gives the days of an issue without the year', () => {
    expect(formatIssueDays(new Date('2026-12-01'), new Date('2026-12-07'), 'en')).toMatch(/^1\s*–\s*7 Dec$/);
    expect(formatIssueDays(new Date('2026-12-01'), new Date('2026-12-07'), 'it')).toMatch(/^0?1\s*–\s*0?7 dic$/);
  });

  it('spells out both months across a month boundary', () => {
    expect(formatIssueDays(new Date('2026-11-24'), new Date('2026-12-01'), 'en')).toMatch(/^24 Nov\s*–\s*1 Dec$/);
  });
});

describe('issue ranges', () => {
  it('put a space on both sides of the dash, like every period on the site', () => {
    expect(formatIssueRange(new Date('2026-12-01'), new Date('2026-12-07'), 'en')).toBe('1 – 7 Dec 2026');
    expect(formatIssueDays(new Date('2026-12-01'), new Date('2026-12-07'), 'en')).toBe('1 – 7 Dec');
  });
});
