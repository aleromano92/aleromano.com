import { describe, expect, it } from 'vitest';
import {
  count,
  eventName,
  eventSign,
  formatDuration,
  formatTimestamp,
  meters,
  requestedDays,
  total,
  trafficPoints,
} from './dashboard';

describe('the range of days the dashboard covers', () => {
  it('is 30 days unless asked otherwise', () => {
    expect(requestedDays(null)).toBe(30);
    expect(requestedDays('')).toBe(30);
    expect(requestedDays('soon')).toBe(30);
  });

  it('is the number asked for', () => {
    expect(requestedDays('7')).toBe(7);
    expect(requestedDays('90')).toBe(90);
    expect(requestedDays('14 days')).toBe(14);
  });

  it('stays between one day and one year', () => {
    expect(requestedDays('0')).toBe(1);
    expect(requestedDays('-5')).toBe(1);
    expect(requestedDays('1')).toBe(1);
    expect(requestedDays('365')).toBe(365);
    expect(requestedDays('4000')).toBe(365);
  });
});

describe('a duration', () => {
  it('reads in seconds under a minute', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(12.4)).toBe('12s');
    expect(formatDuration(59.4)).toBe('59s');
  });

  it('reads in minutes and seconds from a minute on', () => {
    expect(formatDuration(60)).toBe('1m 0s');
    expect(formatDuration(125.6)).toBe('2m 6s');
  });
});

describe('the time of an event', () => {
  it('shows the day and the time in the zone asked for', () => {
    expect(formatTimestamp(1_765_274_400, 'UTC')).toBe('Dec 9, 10:00 AM');
    expect(formatTimestamp(1_765_274_400, 'Europe/Rome')).toBe('Dec 9, 11:00 AM');
  });
});

describe('an event type', () => {
  it('has a name a person reads, or its own code when unknown', () => {
    expect(eventName('page_view')).toBe('Page views');
    expect(eventName('click')).toBe('Clicks');
    expect(eventName('time_on_page')).toBe('Time on page');
    expect(eventName('ai_feature')).toBe('AI features');
    expect(eventName('scroll_depth')).toBe('scroll_depth');
  });

  it('has a sign', () => {
    expect(eventSign('click')).toBe('🖱️');
    expect(eventSign('ai_feature')).toBe('✦');
    expect(eventSign('time_on_page')).toBe('⏱️');
  });
});

describe('numbers on the dashboard', () => {
  it('group their thousands', () => {
    expect(count(0)).toBe('0');
    expect(count(1234567)).toBe('1,234,567');
  });

  it('add up over the rows', () => {
    expect(total([])).toBe(0);
    expect(total([{ count: 3 }, { count: 4 }])).toBe(7);
  });
});

describe('ranked bars', () => {
  it('rank the rows largest first, each as a share of the largest', () => {
    expect(
      meters([
        { name: '/blog', value: 50 },
        { name: '/', value: 200 },
        { name: '/about', value: 33 },
      ]),
    ).toEqual([
      { name: '/', value: 200, share: 100 },
      { name: '/blog', value: 50, share: 25 },
      { name: '/about', value: 33, share: 16.5 },
    ]);
  });

  it('keep only as many rows as asked', () => {
    const rows = [
      { name: 'a', value: 1 },
      { name: 'b', value: 3 },
      { name: 'c', value: 2 },
    ];

    expect(meters(rows, 2).map((meter) => meter.name)).toEqual(['b', 'c']);
    expect(meters(rows)).toHaveLength(3);
  });

  it('are empty bars when nothing was counted', () => {
    expect(meters([{ name: 'a', value: 0 }])).toEqual([{ name: 'a', value: 0, share: 0 }]);
    expect(meters([])).toEqual([]);
  });

  it('leave the rows they were given in their order', () => {
    const rows = [
      { name: 'a', value: 1 },
      { name: 'b', value: 3 },
    ];
    meters(rows);

    expect(rows.map((row) => row.name)).toEqual(['a', 'b']);
  });
});

describe('the daily traffic series', () => {
  it('run from the oldest day to the newest', () => {
    const daily = [
      { date: '2026-12-09', visits: 30, uniqueVisitors: 12, events: 4 },
      { date: '2026-12-08', visits: 20, uniqueVisitors: 9, events: 2 },
    ];

    expect(trafficPoints(daily)).toEqual({
      labels: ['2026-12-08', '2026-12-09'],
      visits: [20, 30],
      unique: [9, 12],
    });
    expect(daily[0].date).toBe('2026-12-09');
  });
});
