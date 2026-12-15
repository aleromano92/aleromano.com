import { describe, it, expect } from 'vitest';
import { collect } from './collect.ts';
import type { Source } from './sources.ts';
import type { Issue } from '../../src/utils/picks/schema.ts';

const now = new Date('2026-12-01T05:17:00Z');

const longBody = `<p>${Array.from({ length: 300 }, (_, i) => `word${i}`).join(' ')}</p>`;

const feed = (items: Array<{ title: string; link: string; date: string }>) =>
  `<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>${items
    .map(
      (item) =>
        `<item><title>${item.title}</title><link>${item.link}</link><pubDate>${item.date}</pubDate><content:encoded><![CDATA[${longBody}]]></content:encoded></item>`,
    )
    .join('')}</channel></rss>`;

const sources: Source[] = [
  { id: 'leaddev', name: 'LeadDev', pool: 'subscription', kind: 'feed', url: 'https://leaddev.com/feed' },
  { id: 'charity', name: 'Charity Majors', pool: 'subscription', kind: 'feed', url: 'https://charity.wtf/feed/' },
  { id: 'fowler', name: 'Martin Fowler', pool: 'bonus', kind: 'feed', url: 'https://martinfowler.com/feed.atom' },
];

const pages: Record<string, string> = {
  'https://leaddev.com/feed': feed([
    { title: 'Calm reviews', link: 'https://leaddev.com/calm?utm_source=rss', date: 'Wed, 25 Nov 2026 10:00:00 GMT' },
    { title: 'Already picked', link: 'https://leaddev.com/old-favourite', date: 'Thu, 26 Nov 2026 10:00:00 GMT' },
  ]),
  'https://martinfowler.com/feed.atom': feed([
    { title: 'Calm reviews (linked)', link: 'https://leaddev.com/calm', date: 'Thu, 26 Nov 2026 10:00:00 GMT' },
    { title: 'Refactoring', link: 'https://martinfowler.com/refactoring', date: 'Fri, 27 Nov 2026 10:00:00 GMT' },
  ]),
};

const fetchText = async (url: string) => {
  if (url in pages) return pages[url];
  throw new Error('HTTP 503');
};

const publishedIssue: Issue = {
  issue: 4,
  from: new Date('2026-11-17'),
  to: new Date('2026-11-23'),
  pubDate: new Date('2026-11-24'),
  mustRead: [{ title: 'Old favourite', url: 'https://leaddev.com/old-favourite', source: 'LeadDev', keep: true, comment: 'x' }],
  niceToRead: [],
};

describe('collect', () => {
  it('builds the run for the next issue number and the week that just ended', async () => {
    const result = await collect({ now, sources, fetchText, published: new Map([['2026-w48', publishedIssue]]), drafts: new Map() });
    expect(result.alreadyPublished).toBe(false);
    expect(result.run).toEqual({ slug: '2026-w49', issue: 5, from: '2026-11-24', to: '2026-11-30', pubDate: '2026-12-01' });
  });

  it('merges duplicates across sources, drops published links and numbers the candidates', async () => {
    const result = await collect({ now, sources, fetchText, published: new Map([['2026-w48', publishedIssue]]), drafts: new Map() });
    expect(result.candidates.map((c) => [c.id, c.url, c.pool, c.alsoIn])).toEqual([
      ['C01', 'https://leaddev.com/calm', 'subscription', ['Martin Fowler']],
      ['C02', 'https://martinfowler.com/refactoring', 'bonus', []],
    ]);
  });

  it('reports unreachable sources instead of silently skipping them, and counts the rest', async () => {
    const result = await collect({ now, sources, fetchText, published: new Map(), drafts: new Map() });
    expect(result.failedSources).toEqual([{ source: 'Charity Majors', error: 'HTTP 503' }]);
    expect(result.sourceCounts).toEqual([
      { source: 'LeadDev', pool: 'subscription', candidates: 2 },
      { source: 'Martin Fowler', pool: 'bonus', candidates: 2 },
    ]);
  });

  it('stops early when the week already has a published issue', async () => {
    let fetched = false;
    const result = await collect({
      now,
      sources,
      fetchText: async () => {
        fetched = true;
        return '';
      },
      published: new Map([['2026-w49', { ...publishedIssue, issue: 5 }]]),
      drafts: new Map(),
    });
    expect(result.alreadyPublished).toBe(true);
    expect(result.candidates).toEqual([]);
    expect(fetched).toBe(false);
  });

  it('passes the taste history and bonus wins through', async () => {
    const withBonus: Issue = { ...publishedIssue, bonus: { title: 'B', url: 'https://anthropic.com/b', source: 'Anthropic', keep: true, comment: 'y' } };
    const result = await collect({
      now,
      sources,
      fetchText,
      published: new Map([['2026-w48', withBonus]]),
      drafts: new Map([['2026-w48', withBonus]]),
    });
    expect(result.history.map((entry) => entry.slug)).toEqual(['2026-w48']);
    expect(result.bonusWins).toEqual([{ source: 'Anthropic', wins: 1 }]);
  });
});
