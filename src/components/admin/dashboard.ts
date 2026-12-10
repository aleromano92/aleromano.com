import type { DailyStats, TrafficPoints } from '../../types/analytics';

export const RANGES = [7, 30, 90] as const;

const DEFAULT_DAYS = 30;
const LONGEST_RANGE = 365;

const EVENT_NAMES: Record<string, string> = {
  page_view: 'Page views',
  click: 'Clicks',
  time_on_page: 'Time on page',
  ai_feature: 'AI features',
};

const EVENT_SIGNS: Record<string, string> = {
  click: '🖱️',
  ai_feature: '✦',
};

export interface Meter {
  name: string;
  value: number;
  share: number;
}

export function requestedDays(param: string | null): number {
  const parsed = param === null ? Number.NaN : Number.parseInt(param, 10);
  if (Number.isNaN(parsed)) return DEFAULT_DAYS;
  return Math.min(Math.max(parsed, 1), LONGEST_RANGE);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
}

export function formatTimestamp(unixSeconds: number, timeZone?: string): string {
  return new Date(unixSeconds * 1000).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  });
}

export function eventName(type: string): string {
  return EVENT_NAMES[type] ?? type;
}

export function eventSign(type: string): string {
  return EVENT_SIGNS[type] ?? '⏱️';
}

export function count(value: number): string {
  return value.toLocaleString('en-US');
}

export function total(rows: readonly { count: number }[]): number {
  return rows.reduce((sum, row) => sum + row.count, 0);
}

export function meters(rows: readonly { name: string; value: number }[], limit = rows.length): Meter[] {
  const ranked = [...rows].sort((a, b) => b.value - a.value).slice(0, limit);
  const largest = Math.max(0, ...ranked.map((row) => row.value));
  return ranked.map(({ name, value }) => ({
    name,
    value,
    share: largest === 0 ? 0 : Math.round((value / largest) * 1000) / 10,
  }));
}

export function trafficPoints(daily: readonly DailyStats[]): TrafficPoints {
  const oldestFirst = [...daily].reverse();
  return {
    labels: oldestFirst.map((day) => day.date),
    visits: oldestFirst.map((day) => day.visits),
    unique: oldestFirst.map((day) => day.uniqueVisitors),
  };
}
