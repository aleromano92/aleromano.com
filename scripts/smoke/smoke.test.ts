import { describe, it, expect } from 'vitest';
import { firstPostPath, logProblems, SMOKE_ROUTES, smokeFailures } from './smoke.ts';

describe('SMOKE_ROUTES', () => {
  it('covers the main pages in both languages and the feeds', () => {
    expect(SMOKE_ROUTES).toEqual(expect.arrayContaining(['/', '/blog', '/it', '/it/blog', '/rss.xml', '/llms.txt']));
  });
});

describe('logProblems', () => {
  it('returns the Astro warning and error lines', () => {
    const log = [
      '10:00:00 [@astrojs/node] Server listening on http://127.0.0.1:4321',
      '10:00:01 [WARN] [content] The collection "picks" does not exist or is empty.',
      '10:00:02 [ERROR] Error: ANALYTICS_SALT environment variable must be set',
    ].join('\n');
    expect(logProblems(log)).toEqual([
      '10:00:01 [WARN] [content] The collection "picks" does not exist or is empty.',
      '10:00:02 [ERROR] Error: ANALYTICS_SALT environment variable must be set',
    ]);
  });

  it('ignores a clean log', () => {
    expect(logProblems('10:00:00 [@astrojs/node] Server listening on http://127.0.0.1:4321\n')).toEqual([]);
  });
});

describe('firstPostPath', () => {
  it('finds the first post link with the given prefix', () => {
    const html = '<a href="/about">About</a><a href="/posts/first-post">First</a><a href="/posts/second">Second</a>';
    expect(firstPostPath(html, '/posts/')).toBe('/posts/first-post');
  });

  it('finds Italian posts, which /it/blog links as /posts/it/<slug>', () => {
    const html = '<a href="/it/posts/tags">Tag</a><a href="/posts/it/it-post">IT</a>';
    expect(firstPostPath(html, '/posts/it/')).toBe('/posts/it/it-post');
  });

  it('skips the tag index and tag pages, returning undefined when there is no post', () => {
    expect(firstPostPath('<a href="/posts/tags">Tags</a><a href="/posts/tags/ai">AI</a>', '/posts/')).toBeUndefined();
  });

  it('finds the post after the tag links', () => {
    expect(firstPostPath('<a href="/posts/tags">Tags</a><a href="/posts/real-post">Post</a>', '/posts/')).toBe('/posts/real-post');
  });
});

describe('smokeFailures', () => {
  it('reports every non-200 route and every log problem', () => {
    const failures = smokeFailures(
      [
        { path: '/', status: 200 },
        { path: '/blog', status: 500 },
      ],
      '10:00:01 [WARN] [content] empty\n',
    );
    expect(failures).toEqual(['GET /blog → 500', 'log: 10:00:01 [WARN] [content] empty']);
  });

  it('passes when every route is 200 and the log is clean', () => {
    expect(smokeFailures([{ path: '/', status: 200 }], '')).toEqual([]);
  });
});
