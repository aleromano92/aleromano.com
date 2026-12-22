import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { issueWeekFor, isoWeekSlug, isWithinWeek, toIsoDate } from './week.ts';

const DAY_MS = 86_400_000;

describe('issueWeekFor', () => {
  it('covers Tuesday to Monday when it runs on the Tuesday cron', () => {
    const week = issueWeekFor(new Date('2026-12-01T05:17:00Z'));
    expect(toIsoDate(week.from)).toBe('2026-11-24');
    expect(toIsoDate(week.to)).toBe('2026-11-30');
    expect(week.slug).toBe('2026-w49');
  });

  it('picks the last complete week when run by hand mid-week', () => {
    const week = issueWeekFor(new Date('2026-11-29T18:00:00Z'));
    expect(toIsoDate(week.from)).toBe('2026-11-17');
    expect(toIsoDate(week.to)).toBe('2026-11-23');
    expect(week.slug).toBe('2026-w48');
  });

  it('does not treat today as complete when run on a Monday', () => {
    const week = issueWeekFor(new Date('2026-11-30T23:59:00Z'));
    expect(toIsoDate(week.to)).toBe('2026-11-23');
  });

  it('always spans seven days ending on a Monday before the run day', () => {
    fc.assert(
      fc.property(fc.date({ min: new Date('2020-01-01'), max: new Date('2035-12-31'), noInvalidDate: true }), (now) => {
        const week = issueWeekFor(now);
        expect(week.to.getUTCDay()).toBe(1);
        expect(week.from.getUTCDay()).toBe(2);
        expect((week.to.getTime() - week.from.getTime()) / DAY_MS).toBe(6);
        expect(week.endExclusive.getTime()).toBe(week.to.getTime() + DAY_MS);
        expect(week.endExclusive.getTime()).toBeLessThanOrEqual(now.getTime());
        expect(now.getTime() - week.endExclusive.getTime()).toBeLessThan(7 * DAY_MS);
      }),
    );
  });
});

describe('isoWeekSlug', () => {
  it.each([
    ['2026-11-30', '2026-w49'],
    ['2026-01-05', '2026-w02'],
    ['2026-12-28', '2026-w53'],
    ['2027-01-04', '2027-w01'],
    ['2024-12-30', '2025-w01'],
    ['2021-01-04', '2021-w01'],
  ])('labels the Monday %s as %s', (monday, slug) => {
    expect(isoWeekSlug(new Date(monday))).toBe(slug);
  });
});

describe('isWithinWeek', () => {
  const week = issueWeekFor(new Date('2026-12-01T05:17:00Z'));

  it('includes the whole first and last day', () => {
    expect(isWithinWeek(new Date('2026-11-24T00:00:00Z'), week)).toBe(true);
    expect(isWithinWeek(new Date('2026-11-30T23:59:59Z'), week)).toBe(true);
  });

  it('excludes the days around it', () => {
    expect(isWithinWeek(new Date('2026-11-23T23:59:59Z'), week)).toBe(false);
    expect(isWithinWeek(new Date('2026-12-01T00:00:00Z'), week)).toBe(false);
  });
});
