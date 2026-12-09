import {
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
  type Plugin,
} from 'chart.js';
import { readToken, rgba } from '../scenes/canvas';
import type { CountryVisits, TrafficPoints } from '../types/analytics';
import { motion } from './motion';
import { onThemeChange } from './theme';

export interface ChartInk {
  first: string;
  second: string;
  text: string;
  surface: string;
  font: string;
}

export type Centroids = Record<string, [number, number]>;

export interface Bubbles {
  labels: string[];
  data: { latitude: number; longitude: number; value: number }[];
}

interface GeoParts {
  geo: typeof import('chartjs-chart-geo');
  outline: unknown;
  centroids: Centroids;
}

const WASH = 0.1;
const GRID = 0.16;
const BUBBLE = 0.6;
const LABEL_GAP = 6;
const HALO = 4;
const NARROWEST_LABELLED = 480;
const WORLD_OUTLINE = '/data/countries-110m.json';
const COUNTRY_CENTROIDS = '/data/country-centroids.json';

export function chartInk(read: (token: string) => string, tone: (color: string) => string): ChartInk {
  return {
    first: tone(read('--chart-1')),
    second: tone(read('--chart-2')),
    text: tone(read('--ink-2')),
    surface: tone(read('--surface')),
    font: read('--font-body'),
  };
}

function lineSeries(label: string, data: number[], tone: string, ink: ChartInk) {
  return {
    label,
    data,
    borderColor: rgba(tone, 1),
    backgroundColor: rgba(tone, WASH),
    borderWidth: 2,
    fill: true,
    tension: 0.3,
    pointRadius: 0,
    pointHoverRadius: 4,
    pointHoverBorderWidth: 2,
    pointHoverBackgroundColor: rgba(tone, 1),
    pointHoverBorderColor: rgba(ink.surface, 1),
  };
}

export function trafficConfig(points: TrafficPoints, ink: ChartInk): ChartConfiguration<'line'> {
  const text = rgba(ink.text, 1);
  const grid = { color: rgba(ink.text, GRID) };
  return {
    type: 'line',
    data: {
      labels: points.labels,
      datasets: [
        lineSeries('Page views', points.visits, ink.first, ink),
        lineSeries('Unique visitors', points.unique, ink.second, ink),
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      scales: {
        x: { grid, border: { display: false }, ticks: { color: text, maxTicksLimit: 10 } },
        y: { grid, border: { display: false }, ticks: { color: text, precision: 0 }, beginAtZero: true },
      },
      plugins: { legend: { labels: { color: text, usePointStyle: true, pointStyle: 'line' } } },
    },
  };
}

export function endLabelOffset(seriesIndex: number): { baseline: 'bottom' | 'top'; shift: number } {
  return seriesIndex === 0 ? { baseline: 'bottom', shift: -LABEL_GAP } : { baseline: 'top', shift: LABEL_GAP };
}

export function roomForEndLabels(chartWidth: number): boolean {
  return chartWidth >= NARROWEST_LABELLED;
}

export function endLabels(ink: ChartInk): Plugin<'line'> {
  return {
    id: 'endLabels',
    afterDatasetsDraw(chart) {
      if (!roomForEndLabels(chart.width)) return;
      const context = chart.ctx;
      context.save();
      context.font = `600 ${Chart.defaults.font.size}px ${ink.font}`;
      context.fillStyle = rgba(ink.text, 1);
      context.strokeStyle = rgba(ink.surface, 1);
      context.lineWidth = HALO;
      context.lineJoin = 'round';
      context.textAlign = 'right';
      chart.data.datasets.forEach((dataset, index) => {
        const last = chart.getDatasetMeta(index).data.at(-1);
        if (!last) return;
        const { baseline, shift } = endLabelOffset(index);
        context.textBaseline = baseline;
        context.strokeText(dataset.label ?? '', last.x - LABEL_GAP, last.y + shift);
        context.fillText(dataset.label ?? '', last.x - LABEL_GAP, last.y + shift);
      });
      context.restore();
    },
  };
}

export function bubbles(countries: readonly CountryVisits[], centroids: Centroids): Bubbles {
  const located = countries.filter((entry) => centroids[entry.country] !== undefined);
  return {
    labels: located.map((entry) => entry.country),
    data: located.map((entry) => ({
      latitude: centroids[entry.country][0],
      longitude: centroids[entry.country][1],
      value: entry.visits,
    })),
  };
}

export function parsePoints<T>(canvas: { dataset: { points?: string } } | null): T | null {
  if (!canvas?.dataset.points) return null;
  try {
    return JSON.parse(canvas.dataset.points) as T;
  } catch {
    return null;
  }
}

function toneProbe(): ((color: string) => string) | null {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  return (color) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    return `${red}, ${green}, ${blue}`;
  };
}

async function loadGeo(): Promise<GeoParts> {
  const [geo, world, centroids] = await Promise.all([
    import('chartjs-chart-geo'),
    fetch(WORLD_OUTLINE).then((response) => response.json()),
    fetch(COUNTRY_CENTROIDS).then((response) => response.json() as Promise<Centroids>),
  ]);
  Chart.register(geo.BubbleMapController, geo.GeoFeature, geo.ProjectionScale, geo.SizeScale);
  const countries = geo.topojson.feature(world, world.objects.countries) as unknown as { features: unknown };
  return { geo, outline: countries.features, centroids };
}

function countryConfig(countries: readonly CountryVisits[], parts: GeoParts, ink: ChartInk) {
  const { labels, data } = bubbles(countries, parts.centroids);
  return {
    type: 'bubbleMap' as const,
    data: {
      labels,
      datasets: [
        {
          label: 'Visitors',
          outline: parts.outline,
          data,
          backgroundColor: rgba(ink.first, BUBBLE),
          borderColor: rgba(ink.first, 1),
          borderWidth: 1,
          outlineBorderColor: rgba(ink.text, GRID * 2),
        },
      ],
    },
    options: {
      showOutline: true,
      showGraticule: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item: { dataIndex: number; raw: unknown }) =>
              `${labels[item.dataIndex] ?? ''}: ${(item.raw as { value?: number }).value ?? 0} visits`,
          },
        },
      },
      scales: {
        projection: { axis: 'x' as const, projection: 'equalEarth' as const },
        size: { axis: 'x' as const, size: [4, 30] as [number, number], ticks: { color: rgba(ink.text, 1) } },
      },
    },
  };
}

export function initAnalyticsCharts(): void {
  const tone = toneProbe();
  if (!tone) return;
  const trafficCanvas = document.querySelector<HTMLCanvasElement>("canvas[data-chart='traffic']");
  const countryCanvas = document.querySelector<HTMLCanvasElement>("canvas[data-chart='countries']");
  const traffic = parsePoints<TrafficPoints>(trafficCanvas);
  const countries = parsePoints<CountryVisits[]>(countryCanvas);
  let geo: Promise<GeoParts> | null = null;
  let charts: Chart[] = [];
  let drawing = 0;

  Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Filler, Legend, Tooltip);

  const draw = (): void => {
    const current = ++drawing;
    const ink = chartInk(readToken, tone);
    charts.forEach((chart) => chart.destroy());
    charts = [];
    Chart.defaults.font.family = ink.font;
    Chart.defaults.animation = motion().allowed() ? Chart.defaults.animation : false;
    if (trafficCanvas && traffic) {
      charts.push(new Chart(trafficCanvas, { ...trafficConfig(traffic, ink), plugins: [endLabels(ink)] }));
    }
    if (!countryCanvas || !countries || countries.length === 0) return;
    geo ??= loadGeo();
    geo
      .then((parts) => {
        if (current !== drawing) return;
        charts.push(new Chart(countryCanvas, countryConfig(countries, parts, ink) as unknown as ChartConfiguration));
      })
      .catch(() => {
        countryCanvas.closest('[data-chart-box]')?.setAttribute('data-failed', '');
      });
  };

  draw();
  onThemeChange(draw);
}
