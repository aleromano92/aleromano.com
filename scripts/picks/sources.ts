import type { Pool } from './candidates.ts';

interface SourceBase {
  id: string;
  name: string;
  pool: Pool;
  mayBePaywalled?: boolean;
}

export interface FeedSource extends SourceBase {
  kind: 'feed';
  url: string;
}

export interface SitemapSource extends SourceBase {
  kind: 'sitemap';
  url: string;
  pathPrefixes: string[];
}

export interface SoftwareLeadWeeklySource extends SourceBase {
  kind: 'software-lead-weekly';
  url: string;
}

export interface HackerNewsSource extends SourceBase {
  kind: 'hacker-news';
  minPoints: number;
  limit: number;
}

export type Source = FeedSource | SitemapSource | SoftwareLeadWeeklySource | HackerNewsSource;

export const SOURCES: readonly Source[] = [
  {
    id: 'pragmatic-engineer',
    name: 'The Pragmatic Engineer',
    pool: 'subscription',
    kind: 'feed',
    url: 'https://newsletter.pragmaticengineer.com/feed',
    mayBePaywalled: true,
  },
  {
    id: 'tech-world-with-milan',
    name: 'Tech World with Milan',
    pool: 'subscription',
    kind: 'feed',
    url: 'https://newsletter.techworld-with-milan.com/feed',
    mayBePaywalled: true,
  },
  { id: 'addy-osmani-newsletter', name: 'Addy Osmani', pool: 'subscription', kind: 'feed', url: 'https://addyo.substack.com/feed' },
  { id: 'addy-osmani-blog', name: 'Addy Osmani', pool: 'subscription', kind: 'feed', url: 'https://addyosmani.com/rss.xml' },
  { id: 'charity-majors', name: 'Charity Majors', pool: 'subscription', kind: 'feed', url: 'https://charity.wtf/feed/' },
  {
    id: 'seattle-data-guy',
    name: 'Seattle Data Guy',
    pool: 'subscription',
    kind: 'feed',
    url: 'https://seattledataguy.substack.com/feed',
    mayBePaywalled: true,
  },
  { id: 'growth-design', name: 'growth.design', pool: 'subscription', kind: 'feed', url: 'https://growth.design/case-studies/rss' },
  { id: 'leaddev', name: 'LeadDev', pool: 'subscription', kind: 'feed', url: 'https://leaddev.com/feed' },
  {
    id: 'software-lead-weekly',
    name: 'Software Lead Weekly',
    pool: 'subscription',
    kind: 'software-lead-weekly',
    url: 'https://softwareleadweekly.com',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    pool: 'bonus',
    kind: 'sitemap',
    url: 'https://www.anthropic.com/sitemap.xml',
    pathPrefixes: ['/news/', '/engineering/', '/research/'],
  },
  {
    id: 'dario-amodei',
    name: 'Dario Amodei',
    pool: 'bonus',
    kind: 'sitemap',
    url: 'https://www.darioamodei.com/sitemap.xml',
    pathPrefixes: ['/post/', '/essay/'],
  },
  { id: 'simon-willison', name: 'Simon Willison', pool: 'bonus', kind: 'feed', url: 'https://simonwillison.net/atom/entries/' },
  { id: 'martin-fowler', name: 'Martin Fowler', pool: 'bonus', kind: 'feed', url: 'https://martinfowler.com/feed.atom' },
  {
    id: 'lennys-newsletter',
    name: "Lenny's Newsletter",
    pool: 'bonus',
    kind: 'feed',
    url: 'https://www.lennysnewsletter.com/feed',
    mayBePaywalled: true,
  },
  { id: 'hacker-news', name: 'Hacker News', pool: 'bonus', kind: 'hacker-news', minPoints: 400, limit: 15 },
];
