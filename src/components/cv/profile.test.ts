import { describe, expect, it } from 'vitest';
import { formatPeriod } from '../../utils/dates';
import { printedAddress, profile } from './profile';
import { cvStrings } from './strings';

describe('the CV profile', () => {
  it('writes every study period so the site can format it', () => {
    expect(profile.education.map((study) => formatPeriod(study.period, 'en'))).toEqual([
      'Mar 2013 – Jan 2018',
      'Sep 2006 – Jan 2011',
    ]);
  });

  it('lists the talks from the most recent', () => {
    const years = profile.talks.map((talk) => talk.year);

    expect(years).toEqual([...years].sort((a, b) => b - a));
  });

  it('prints an address without its protocol and without www', () => {
    expect(printedAddress('https://aleromano.com')).toBe('aleromano.com');
    expect(printedAddress('http://example.com/a')).toBe('example.com/a');
    expect(printedAddress('https://www.linkedin.com/in/someone')).toBe('linkedin.com/in/someone');
    expect(printedAddress('aleromano.com/https://www.')).toBe('aleromano.com/https://www.');
    expect(printedAddress('https://wwwx.example.com')).toBe('wwwx.example.com');
  });
});

describe('the CV interface', () => {
  it('has every text in both languages', () => {
    expect(Object.keys(cvStrings('it'))).toEqual(Object.keys(cvStrings('en')));
    expect(cvStrings('it').download).toBe('Scarica il PDF');
    expect(cvStrings('en').download).toBe('Download PDF');
  });
});
