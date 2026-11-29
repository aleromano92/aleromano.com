import { describe, it, expect } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../src/mocks/server';
import { httpFetchText } from './http.ts';

describe('httpFetchText', () => {
  it('returns the body and identifies itself generically', async () => {
    let userAgent: string | null = null;
    server.use(
      http.get('https://feeds.example/rss', ({ request }) => {
        userAgent = request.headers.get('user-agent');
        return HttpResponse.text('<rss/>');
      }),
    );
    expect(await httpFetchText('https://feeds.example/rss')).toBe('<rss/>');
    expect(userAgent).toBe('Mozilla/5.0 (compatible; weekly-picks/1.0)');
  });

  it('fails with the status on a non-2xx response', async () => {
    server.use(http.get('https://feeds.example/down', () => new HttpResponse(null, { status: 503 })));
    await expect(httpFetchText('https://feeds.example/down')).rejects.toThrow('HTTP 503');
  });
});
