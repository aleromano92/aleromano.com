import { describe, it, expect } from 'vitest';
import { hackerNewsSearchUrl, parseHackerNewsHits } from './hacker-news.ts';

describe('hackerNewsSearchUrl', () => {
  it('asks Algolia for the stories above the point threshold created in the week', () => {
    const url = new URL(
      hackerNewsSearchUrl({ from: new Date('2026-11-24T00:00:00Z'), endExclusive: new Date('2026-12-01T00:00:00Z') }, 400),
    );
    expect(url.origin + url.pathname).toBe('https://hn.algolia.com/api/v1/search');
    expect(url.searchParams.get('tags')).toBe('story');
    expect(url.searchParams.get('numericFilters')).toBe('points>400,created_at_i>=1795478400,created_at_i<1796083200');
  });
});

describe('parseHackerNewsHits', () => {
  const response = {
    hits: [
      {
        objectID: '1',
        title: 'Ladybird is now in alpha',
        url: 'https://ladybird.org/posts/alpha/?utm_source=hn',
        points: 2476,
        created_at: '2026-11-25T10:00:00Z',
      },
      { objectID: '2', title: 'Ask HN: What are you reading?', url: null, points: 900, created_at: '2026-11-25T10:00:00Z' },
      { objectID: '3', title: 'Smaller story', url: 'https://example.com/s', points: 500, created_at: '2026-11-26T10:00:00Z' },
    ],
  };

  it('keeps link stories with a clean URL, the points and the discussion link, highest points first', () => {
    expect(parseHackerNewsHits(response)).toEqual([
      {
        title: 'Ladybird is now in alpha',
        url: 'https://ladybird.org/posts/alpha/',
        points: 2476,
        discussionUrl: 'https://news.ycombinator.com/item?id=1',
        publishedAt: new Date('2026-11-25T10:00:00Z'),
      },
      {
        title: 'Smaller story',
        url: 'https://example.com/s',
        points: 500,
        discussionUrl: 'https://news.ycombinator.com/item?id=3',
        publishedAt: new Date('2026-11-26T10:00:00Z'),
      },
    ]);
  });

  it('tolerates an unexpected payload', () => {
    expect(parseHackerNewsHits({})).toEqual([]);
    expect(parseHackerNewsHits(null)).toEqual([]);
  });
});
