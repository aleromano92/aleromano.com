import { describe, it, expect } from 'vitest';
import { itemsFromSource } from './source-items.ts';
import { issueWeekFor } from './week.ts';
import type { Source } from './sources.ts';

const week = issueWeekFor(new Date('2026-12-01T05:17:00Z'));

function fakeFetch(pages: Record<string, string>) {
  const requested: string[] = [];
  const fetchText = async (url: string) => {
    requested.push(url);
    if (!(url in pages)) throw new Error(`HTTP 404 for ${url}`);
    return pages[url];
  };
  return { fetchText, requested };
}

const rssItem = (title: string, date: string, link = `https://leaddev.com/${title}`) =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><description>About ${title}</description><content:encoded><![CDATA[<p>Body of ${title}</p>]]></content:encoded></item>`;

describe('itemsFromSource — feed', () => {
  const source: Source = { id: 'leaddev', name: 'LeadDev', pool: 'subscription', kind: 'feed', url: 'https://leaddev.com/feed' };

  it('keeps only the items published in the issue week', async () => {
    const { fetchText } = fakeFetch({
      'https://leaddev.com/feed': `<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>${[
        rssItem('inside', 'Wed, 25 Nov 2026 10:00:00 GMT'),
        rssItem('too-old', 'Mon, 23 Nov 2026 23:00:00 GMT'),
        rssItem('too-new', 'Tue, 01 Dec 2026 01:00:00 GMT'),
      ].join('')}</channel></rss>`,
    });
    const items = await itemsFromSource(source, week, fetchText);
    expect(items).toEqual([
      {
        url: 'https://leaddev.com/inside',
        title: 'inside',
        publishedAt: new Date('2026-11-25T10:00:00Z'),
        summary: 'About inside',
        text: 'Body of inside',
        readingMinutes: null,
      },
    ]);
  });

  it('fails loudly when the feed cannot be fetched', async () => {
    const { fetchText } = fakeFetch({});
    await expect(itemsFromSource(source, week, fetchText)).rejects.toThrow('HTTP 404');
  });
});

describe('itemsFromSource — sitemap', () => {
  const source: Source = {
    id: 'anthropic',
    name: 'Anthropic',
    pool: 'bonus',
    kind: 'sitemap',
    url: 'https://www.anthropic.com/sitemap.xml',
    pathPrefixes: ['/news/'],
  };

  it('proposes the recently modified pages and asks for their publication date to be checked', async () => {
    const { fetchText } = fakeFetch({
      'https://www.anthropic.com/sitemap.xml': `<urlset>
        <url><loc>https://www.anthropic.com/news/fresh</loc><lastmod>2026-11-25T10:00:00Z</lastmod></url>
        <url><loc>https://www.anthropic.com/news/stale</loc><lastmod>2026-11-01T10:00:00Z</lastmod></url>
        <url><loc>https://www.anthropic.com/news/undated</loc></url>
      </urlset>`,
    });
    const items = await itemsFromSource(source, week, fetchText);
    expect(items.map((item) => [item.url, item.needsPublishedDate])).toEqual([['https://www.anthropic.com/news/fresh', true]]);
  });
});

describe('itemsFromSource — Software Lead Weekly', () => {
  const source: Source = {
    id: 'software-lead-weekly',
    name: 'Software Lead Weekly',
    pool: 'subscription',
    kind: 'software-lead-weekly',
    url: 'https://softwareleadweekly.com',
  };

  const issue = (n: number, date: string, link: string) =>
    `<html><head><title>Issue #${n}, ${date} - SoftwareLeadWeekly</title></head><body><div><a href="${link}" class="post-title">Item of ${n}</a><br>3 minutes read.<br><br> Why it matters. <br><br><b>Read</b> it later</div></body></html>`;

  it('walks back from the latest issue and keeps the ones published in the week, crediting the original site', async () => {
    const { fetchText, requested } = fakeFetch({
      'https://softwareleadweekly.com': '<a href="/issues/732">latest</a><a href="/issues/731">prev</a>',
      'https://softwareleadweekly.com/issues/732': issue(732, '4th December 2026', 'https://later.dev/x'),
      'https://softwareleadweekly.com/issues/731': issue(731, '27th November 2026', 'https://www.seangoedecke.com/post/'),
      'https://softwareleadweekly.com/issues/730': issue(730, '20th November 2026', 'https://older.dev/y'),
    });
    const items = await itemsFromSource(source, week, fetchText);
    expect(items).toEqual([
      {
        url: 'https://www.seangoedecke.com/post/',
        title: 'Item of 731',
        publishedAt: new Date('2026-11-27T00:00:00Z'),
        summary: 'Why it matters.',
        text: '',
        readingMinutes: 3,
        source: 'seangoedecke.com',
        via: 'Software Lead Weekly',
      },
    ]);
    expect(requested).not.toContain('https://softwareleadweekly.com/issues/729');
  });

  it('fails loudly when the home page links no issue', async () => {
    const { fetchText } = fakeFetch({ 'https://softwareleadweekly.com': '<html></html>' });
    await expect(itemsFromSource(source, week, fetchText)).rejects.toThrow('no issue');
  });
});

describe('itemsFromSource — Hacker News', () => {
  const source: Source = { id: 'hacker-news', name: 'Hacker News', pool: 'bonus', kind: 'hacker-news', minPoints: 400, limit: 1 };

  it('keeps the top stories as signals, crediting the original site', async () => {
    const payload = {
      hits: [
        { objectID: '1', title: 'Big', url: 'https://www.big.com/a', points: 900, created_at: '2026-11-25T10:00:00Z' },
        { objectID: '2', title: 'Small', url: 'https://small.com/b', points: 500, created_at: '2026-11-25T10:00:00Z' },
      ],
    };
    const fetchText = async () => JSON.stringify(payload);
    const items = await itemsFromSource(source, week, fetchText);
    expect(items).toEqual([
      {
        url: 'https://www.big.com/a',
        title: 'Big',
        publishedAt: new Date('2026-11-25T10:00:00Z'),
        summary: '',
        text: '',
        readingMinutes: null,
        source: 'big.com',
        via: 'Hacker News',
        hackerNews: { points: 900, discussionUrl: 'https://news.ycombinator.com/item?id=1' },
      },
    ]);
  });
});
