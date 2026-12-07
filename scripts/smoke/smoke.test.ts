import { describe, it, expect } from 'vitest';
import { dockerfileNodeMajor, firstPostPath, logProblems, nodeVersionFailures, SMOKE_ROUTES, smokeFailures, visitRoutes } from './smoke.ts';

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

describe('visitRoutes', () => {
  it('visits every smoke route, then the first post each blog index links to', async () => {
    const visited: string[] = [];
    const get = async (route: string) => {
      visited.push(route);
      const body = route === '/blog' ? '<a href="/posts/first-post">First</a>' : route === '/it/blog' ? '<a href="/posts/it/primo">Primo</a>' : '';
      return { status: route === '/about' ? 500 : 200, body };
    };

    const results = await visitRoutes(get);

    expect(visited).toEqual([...SMOKE_ROUTES, '/posts/first-post', '/posts/it/primo']);
    expect(results.find((result) => result.path === '/about')).toEqual({ path: '/about', status: 500 });
    expect(results.at(-1)).toEqual({ path: '/posts/it/primo', status: 200 });
  });

  it('visits only the fixed routes when the blog indexes link to no post', async () => {
    const results = await visitRoutes(async () => ({ status: 200, body: '' }));
    expect(results.map((result) => result.path)).toEqual(SMOKE_ROUTES);
  });
});

describe('the Node version in the image', () => {
  it('reads the major from the Dockerfile base image, with or without a registry prefix', () => {
    expect(dockerfileNodeMajor('# comment\nFROM mirror.gcr.io/library/node:26-alpine AS base\nFROM base AS runtime\n')).toBe('26');
    expect(dockerfileNodeMajor('FROM node:24.3.0-alpine\n')).toBe('24');
    expect(dockerfileNodeMajor('FROM alpine:3.24\n')).toBeUndefined();
  });

  it('accepts a container on the major the Dockerfile asks for', () => {
    expect(nodeVersionFailures('26', 'v26.14.0\n')).toEqual([]);
  });

  it('fails when the container runs another major, or none could be read', () => {
    expect(nodeVersionFailures('26', 'v24.23.0\n')).toEqual(['the container runs Node v24.23.0, the Dockerfile asks for 26']);
    expect(nodeVersionFailures('26', '')).toEqual(['the container runs Node unknown, the Dockerfile asks for 26']);
    expect(nodeVersionFailures(undefined, 'v26.14.0')).toEqual(['the Dockerfile names no Node base image']);
  });
});
