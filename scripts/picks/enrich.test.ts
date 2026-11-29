import { describe, it, expect } from 'vitest';
import { enrichItems, mapWithConcurrency } from './enrich.ts';
import type { PendingItem } from './source-items.ts';
import { issueWeekFor } from './week.ts';

const week = issueWeekFor(new Date('2026-12-01T05:17:00Z'));

const paragraphs = (n: number) =>
  Array.from({ length: n }, (_, i) => `<p>Paragraph ${i} explains how engineering leaders run calm incident reviews and keep ownership clear across teams.</p>`).join('');

const articlePage = (head: string, paragraphCount: number) =>
  `<!doctype html><html><head><title>Fetched title</title>${head}</head><body><article><h1>Fetched title</h1>${paragraphs(paragraphCount)}</article></body></html>`;

const item = (overrides: Partial<PendingItem> = {}): PendingItem => ({
  url: 'https://example.com/a',
  title: 'Feed title',
  publishedAt: new Date('2026-11-25T10:00:00Z'),
  summary: '',
  text: 'short preview',
  readingMinutes: null,
  ...overrides,
});

describe('enrichItems', () => {
  it('replaces a short preview with the full article text', async () => {
    const fetchText = async () => articlePage('', 20);
    const [enriched] = await enrichItems([item()], week, fetchText);
    expect(enriched.text).toContain('Paragraph 19');
    expect(enriched.title).toBe('Feed title');
  });

  it('does not fetch items whose feed already carries the full text', async () => {
    const requested: string[] = [];
    const longText = Array.from({ length: 300 }, () => 'word').join(' ');
    const fetchText = async (url: string) => {
      requested.push(url);
      return '';
    };
    const [enriched] = await enrichItems([item({ text: longText })], week, fetchText);
    expect(requested).toEqual([]);
    expect(enriched.text).toBe(longText);
  });

  it('never fetches hosts that hide their content from crawlers', async () => {
    const requested: string[] = [];
    const fetchText = async (url: string) => {
      requested.push(url);
      return '';
    };
    await enrichItems(
      [item({ url: 'https://x.com/a/status/1' }), item({ url: 'https://youtu.be/abc' }), item({ url: 'https://docs.google.com/document/d/1/edit' })],
      week,
      fetchText,
    );
    expect(requested).toEqual([]);
  });

  it('keeps the preview when the article cannot be fetched', async () => {
    const fetchText = async () => {
      throw new Error('HTTP 403');
    };
    const [enriched] = await enrichItems([item()], week, fetchText);
    expect(enriched.text).toBe('short preview');
  });

  it('fills the title and checks the date of sitemap pages, dropping those published outside the week', async () => {
    const pages: Record<string, string> = {
      'https://www.anthropic.com/news/in-week': articlePage('<meta property="article:published_time" content="2026-11-26T00:00:00Z">', 5),
      'https://www.anthropic.com/news/older': articlePage('<meta property="article:published_time" content="2026-10-01T00:00:00Z">', 5),
      'https://www.anthropic.com/research/team/alignment': articlePage('', 5),
    };
    const fetchText = async (url: string) => pages[url];
    const pending = Object.keys(pages).map((url) => item({ url, title: '', publishedAt: null, text: '', needsPublishedDate: true }));
    const enriched = await enrichItems(pending, week, fetchText);
    expect(enriched).toHaveLength(1);
    expect(enriched[0]).toMatchObject({
      url: 'https://www.anthropic.com/news/in-week',
      title: 'Fetched title',
      publishedAt: new Date('2026-11-26T00:00:00Z'),
    });
    expect(enriched[0]).not.toHaveProperty('needsPublishedDate');
  });

  it('drops a sitemap page that cannot be fetched, since its date is unknown', async () => {
    const fetchText = async () => {
      throw new Error('timeout');
    };
    const pending = [item({ title: '', publishedAt: null, text: '', needsPublishedDate: true })];
    expect(await enrichItems(pending, week, fetchText)).toEqual([]);
  });
});

describe('mapWithConcurrency', () => {
  it('preserves order and never runs more than the limit at once', async () => {
    let running = 0;
    let peak = 0;
    const result = await mapWithConcurrency([5, 1, 3, 2, 4], 2, async (n) => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, n));
      running--;
      return n * 10;
    });
    expect(result).toEqual([50, 10, 30, 20, 40]);
    expect(peak).toBe(2);
  });

  it('handles an empty list', async () => {
    expect(await mapWithConcurrency([], 3, async (n: number) => n)).toEqual([]);
  });
});
