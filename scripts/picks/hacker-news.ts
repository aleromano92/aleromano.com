import { canonicalizeUrl } from './canonical-url.ts';
import type { IssueWeek } from './week.ts';

export interface HackerNewsStory {
  title: string;
  url: string;
  points: number;
  discussionUrl: string;
  publishedAt: Date | null;
}

interface AlgoliaHit {
  objectID?: string;
  title?: string;
  url?: string | null;
  points?: number;
  created_at?: string;
}

const toEpochSeconds = (date: Date) => Math.floor(date.getTime() / 1000);

export function hackerNewsSearchUrl(week: Pick<IssueWeek, 'from' | 'endExclusive'>, minPoints: number): string {
  const url = new URL('https://hn.algolia.com/api/v1/search');
  url.searchParams.set('tags', 'story');
  url.searchParams.set(
    'numericFilters',
    `points>${minPoints},created_at_i>=${toEpochSeconds(week.from)},created_at_i<${toEpochSeconds(week.endExclusive)}`,
  );
  url.searchParams.set('hitsPerPage', '50');
  return url.toString();
}

function toStory(hit: AlgoliaHit): HackerNewsStory | null {
  const url = canonicalizeUrl(hit.url ?? '');
  if (url === null || !hit.objectID || !hit.title) return null;
  const publishedAt = hit.created_at ? new Date(hit.created_at) : null;
  return {
    title: hit.title,
    url,
    points: hit.points ?? 0,
    discussionUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
    publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
  };
}

export function parseHackerNewsHits(payload: unknown): HackerNewsStory[] {
  const hits = (payload as { hits?: unknown } | null)?.hits;
  if (!Array.isArray(hits)) return [];
  return hits
    .map((hit: AlgoliaHit) => toStory(hit))
    .filter((story): story is HackerNewsStory => story !== null)
    .sort((a, b) => b.points - a.points);
}
