import { describe, it, expect } from 'vitest';
import { parseSitemap } from './sitemap.ts';

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://www.anthropic.com/</loc><lastmod>2026-11-23T20:35:06.661Z</lastmod></url>
  <url><loc>https://www.anthropic.com/news/ipo-close</loc><lastmod>2026-11-20T12:41:01.161Z</lastmod></url>
  <url><loc>https://www.anthropic.com/research/migrating-api-to-rust</loc><lastmod>2026-11-25T16:27:43.869Z</lastmod></url>
  <url><loc>https://www.anthropic.com/careers</loc><lastmod>2026-11-25T16:27:43.869Z</lastmod></url>
  <url><loc>https://www.anthropic.com/engineering/no-date</loc></url>
</urlset>`;

describe('parseSitemap', () => {
  it('keeps only the paths the source is interested in', () => {
    const entries = parseSitemap(sitemap, ['/news/', '/research/', '/engineering/']);
    expect(entries.map((e) => e.url)).toEqual([
      'https://www.anthropic.com/news/ipo-close',
      'https://www.anthropic.com/research/migrating-api-to-rust',
      'https://www.anthropic.com/engineering/no-date',
    ]);
  });

  it('parses lastmod and leaves it unknown when missing', () => {
    const entries = parseSitemap(sitemap, ['/research/', '/engineering/']);
    expect(entries[0].lastModified?.toISOString()).toBe('2026-11-25T16:27:43.869Z');
    expect(entries[1].lastModified).toBeNull();
  });

  it('handles a single-entry sitemap and a non-sitemap document', () => {
    const single = `<urlset><url><loc>https://darioamodei.com/post/essay</loc><lastmod>2026-11-05</lastmod></url></urlset>`;
    expect(parseSitemap(single, ['/post/'])).toHaveLength(1);
    expect(parseSitemap('<html></html>', ['/post/'])).toEqual([]);
  });
});
