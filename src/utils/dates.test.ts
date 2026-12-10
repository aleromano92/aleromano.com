import { describe, expect, it } from 'vitest';
import { formatLongDate, formatPeriod, formatReadingTime, isoDay } from './dates';

describe('formatLongDate', () => {
  it('writes a single date in full, per language', () => {
    const date = new Date('2026-06-24T00:00:00Z');
    expect(formatLongDate(date, 'en')).toBe('June 24, 2026');
    expect(formatLongDate(date, 'it')).toBe('24 giugno 2026');
  });

  it('reads the date in UTC so it never shifts by a day', () => {
    expect(formatLongDate(new Date('2026-06-24T23:30:00Z'), 'en')).toBe('June 24, 2026');
    expect(formatLongDate(new Date('2026-06-24T00:10:00Z'), 'en')).toBe('June 24, 2026');
  });
});

describe('isoDay', () => {
  it('gives the machine-readable day', () => {
    expect(isoDay(new Date('2026-06-24T10:00:00Z'))).toBe('2026-06-24');
  });
});

describe('formatReadingTime', () => {
  it('labels the minutes per language', () => {
    expect(formatReadingTime(11, 'en')).toBe('11 min read');
    expect(formatReadingTime(11, 'it')).toBe('11 min di lettura');
  });
});

describe('formatPeriod', () => {
  it('abbreviates the month and joins with an en dash', () => {
    expect(formatPeriod('December 2023 - February 2025', 'en')).toBe('Dec 2023 – Feb 2025');
    expect(formatPeriod('2019/11 - 2023/11', 'en')).toBe('Nov 2019 – Nov 2023');
  });

  it('keeps an open period open, per language', () => {
    expect(formatPeriod('2025/03 - present', 'en')).toBe('Mar 2025 – Present');
    expect(formatPeriod('March 2025 - Present', 'it')).toBe('mar 2025 – Oggi');
    expect(formatPeriod('Marzo 2025 – Oggi', 'en')).toBe('Mar 2025 – Present');
  });

  it('understands Italian month names', () => {
    expect(formatPeriod('Dicembre 2023 - Febbraio 2025', 'it')).toBe('dic 2023 – feb 2025');
  });

  it('reads a year and month written with a dash, as content files store them', () => {
    expect(formatPeriod('2019-11 - 2023-11', 'en')).toBe('Nov 2019 – Nov 2023');
    expect(formatPeriod('2025-03 - present', 'en')).toBe('Mar 2025 – Present');
  });

  it('accepts any dash between the two points', () => {
    expect(formatPeriod('2019/11 – 2023/11', 'en')).toBe('Nov 2019 – Nov 2023');
    expect(formatPeriod('2019/11 — 2023/11', 'en')).toBe('Nov 2019 – Nov 2023');
  });

  it('leaves text it does not understand as it is', () => {
    expect(formatPeriod('2015 - 2017', 'en')).toBe('2015 – 2017');
    expect(formatPeriod('Summer 2020', 'en')).toBe('Summer 2020');
  });
});
