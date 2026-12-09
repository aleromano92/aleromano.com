import { describe, expect, it } from 'vitest';
import {
  bubbles,
  chartInk,
  endLabelOffset,
  parsePoints,
  roomForEndLabels,
  trafficConfig,
  type ChartInk,
} from './analytics-charts';

const ink: ChartInk = { first: '97, 28, 187', second: '190, 114, 0', text: '60, 50, 90', surface: '255, 248, 206', font: 'Nunito' };

describe('the colours a chart is drawn with', () => {
  it('come from the Tokens of the current Theme', () => {
    const tokens: Record<string, string> = {
      '--chart-1': 'violet',
      '--chart-2': 'amber',
      '--ink-2': 'ink',
      '--surface': 'cream',
      '--font-body': 'Nunito Sans Variable, sans-serif',
    };

    expect(chartInk((token) => tokens[token], (color) => `tone of ${color}`)).toEqual({
      first: 'tone of violet',
      second: 'tone of amber',
      text: 'tone of ink',
      surface: 'tone of cream',
      font: 'Nunito Sans Variable, sans-serif',
    });
  });
});

describe('the daily traffic chart', () => {
  const config = trafficConfig({ labels: ['Mon', 'Tue'], visits: [10, 20], unique: [4, 9] }, ink);
  const [views, unique] = config.data.datasets;

  it('draws page views and unique visitors over the days, on one axis', () => {
    expect(config.type).toBe('line');
    expect(config.data.labels).toEqual(['Mon', 'Tue']);
    expect(views.label).toBe('Page views');
    expect(views.data).toEqual([10, 20]);
    expect(unique.label).toBe('Unique visitors');
    expect(unique.data).toEqual([4, 9]);
    expect(Object.keys(config.options?.scales ?? {})).toEqual(['x', 'y']);
  });

  it('gives each series its own colour, as a thin line over a faint wash', () => {
    expect(views.borderColor).toBe('rgba(97, 28, 187,1.000)');
    expect(views.backgroundColor).toBe('rgba(97, 28, 187,0.100)');
    expect(unique.borderColor).toBe('rgba(190, 114, 0,1.000)');
    expect(unique.backgroundColor).toBe('rgba(190, 114, 0,0.100)');
    expect(views.borderWidth).toBe(2);
    expect(views.fill).toBe(true);
  });

  it('shows a point only under the pointer, ringed in the surface colour', () => {
    expect(views.pointRadius).toBe(0);
    expect(views.pointHoverRadius).toBe(4);
    expect(views.pointHoverBorderColor).toBe('rgba(255, 248, 206,1.000)');
    expect(views.pointHoverBackgroundColor).toBe('rgba(97, 28, 187,1.000)');
  });

  it('keeps axes and legend in the text colour, with a faint grid, starting at zero', () => {
    const scales = config.options?.scales as Record<string, { grid: { color: string }; ticks: { color: string }; beginAtZero?: boolean }>;

    expect(scales.x.ticks.color).toBe('rgba(60, 50, 90,1.000)');
    expect(scales.y.ticks.color).toBe('rgba(60, 50, 90,1.000)');
    expect(scales.x.grid.color).toBe('rgba(60, 50, 90,0.160)');
    expect(scales.y.beginAtZero).toBe(true);
    expect(config.options?.plugins?.legend?.labels?.color).toBe('rgba(60, 50, 90,1.000)');
  });

  it('reads every series at the day under the pointer', () => {
    expect(config.options?.interaction).toEqual({ intersect: false, mode: 'index' });
  });
});

describe('the label at the end of a line', () => {
  it('sits above the first series and below the second, so the two never overlap', () => {
    expect(endLabelOffset(0)).toEqual({ baseline: 'bottom', shift: -6 });
    expect(endLabelOffset(1)).toEqual({ baseline: 'top', shift: 6 });
  });

  it('is left to the legend on a chart too narrow to hold it', () => {
    expect(roomForEndLabels(479)).toBe(false);
    expect(roomForEndLabels(480)).toBe(true);
  });
});

describe('the bubbles on the country map', () => {
  const centroids = { IT: [41.9, 12.5], NL: [52.1, 5.3] } as Record<string, [number, number]>;

  it('places each country at its centre, sized by its visits', () => {
    expect(bubbles([{ country: 'IT', visits: 40 }, { country: 'NL', visits: 7 }], centroids)).toEqual({
      labels: ['IT', 'NL'],
      data: [
        { latitude: 41.9, longitude: 12.5, value: 40 },
        { latitude: 52.1, longitude: 5.3, value: 7 },
      ],
    });
  });

  it('leaves out a country it cannot place', () => {
    expect(bubbles([{ country: 'XX', visits: 3 }, { country: 'NL', visits: 7 }], centroids)).toEqual({
      labels: ['NL'],
      data: [{ latitude: 52.1, longitude: 5.3, value: 7 }],
    });
    expect(bubbles([], centroids)).toEqual({ labels: [], data: [] });
  });
});

describe('the data a chart canvas carries', () => {
  it('is read from its points attribute', () => {
    expect(parsePoints<number[]>({ dataset: { points: '[1,2,3]' } })).toEqual([1, 2, 3]);
  });

  it('is nothing when the canvas or the attribute is missing, or the data is broken', () => {
    expect(parsePoints(null)).toBeNull();
    expect(parsePoints({ dataset: {} })).toBeNull();
    expect(parsePoints({ dataset: { points: '' } })).toBeNull();
    expect(parsePoints({ dataset: { points: '{broken' } })).toBeNull();
  });
});
