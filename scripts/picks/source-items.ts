import type { RawItem } from './candidates.ts';
import { parseFeed } from './feed.ts';
import { hackerNewsSearchUrl, parseHackerNewsHits } from './hacker-news.ts';
import { parseSitemap } from './sitemap.ts';
import { latestIssueNumber, parseIssue } from './software-lead-weekly.ts';
import type { FeedSource, HackerNewsSource, SitemapSource, SoftwareLeadWeeklySource, Source } from './sources.ts';
import { isWithinWeek } from './week.ts';
import type { IssueWeek } from './week.ts';

export type FetchText = (url: string) => Promise<string>;

export interface PendingItem extends RawItem {
  needsPublishedDate?: boolean;
}

const MAX_SOFTWARE_LEAD_WEEKLY_ISSUES = 3;

function siteLabel(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}

async function fromFeed(source: FeedSource, week: IssueWeek, fetchText: FetchText): Promise<PendingItem[]> {
  return parseFeed(await fetchText(source.url))
    .filter((item) => item.publishedAt !== null && isWithinWeek(item.publishedAt, week))
    .map((item) => ({
      url: item.url,
      title: item.title,
      publishedAt: item.publishedAt,
      summary: item.summary,
      text: item.contentText,
      readingMinutes: null,
    }));
}

async function fromSitemap(source: SitemapSource, week: IssueWeek, fetchText: FetchText): Promise<PendingItem[]> {
  return parseSitemap(await fetchText(source.url), source.pathPrefixes)
    .filter((entry) => entry.lastModified !== null && entry.lastModified.getTime() >= week.from.getTime())
    .map((entry) => ({
      url: entry.url,
      title: '',
      publishedAt: null,
      summary: '',
      text: '',
      readingMinutes: null,
      needsPublishedDate: true,
    }));
}

async function fromSoftwareLeadWeekly(
  source: SoftwareLeadWeeklySource,
  week: IssueWeek,
  fetchText: FetchText,
): Promise<PendingItem[]> {
  const latest = latestIssueNumber(await fetchText(source.url));
  if (latest === null) throw new Error(`no issue linked from ${source.url}`);

  const items: PendingItem[] = [];
  for (let number = latest; number > latest - MAX_SOFTWARE_LEAD_WEEKLY_ISSUES; number--) {
    const issue = parseIssue(await fetchText(`${source.url}/issues/${number}`));
    if (issue.publishedAt === null) continue;
    if (issue.publishedAt.getTime() < week.from.getTime()) break;
    if (!isWithinWeek(issue.publishedAt, week)) continue;
    for (const item of issue.items) {
      items.push({
        url: item.url,
        title: item.title,
        publishedAt: issue.publishedAt,
        summary: item.blurb,
        text: '',
        readingMinutes: item.readingMinutes,
        source: siteLabel(item.url),
        via: source.name,
      });
    }
  }
  return items;
}

async function fromHackerNews(source: HackerNewsSource, week: IssueWeek, fetchText: FetchText): Promise<PendingItem[]> {
  const payload: unknown = JSON.parse(await fetchText(hackerNewsSearchUrl(week, source.minPoints)));
  return parseHackerNewsHits(payload)
    .slice(0, source.limit)
    .map((story) => ({
      url: story.url,
      title: story.title,
      publishedAt: story.publishedAt,
      summary: '',
      text: '',
      readingMinutes: null,
      source: siteLabel(story.url),
      via: source.name,
      hackerNews: { points: story.points, discussionUrl: story.discussionUrl },
    }));
}

export function itemsFromSource(source: Source, week: IssueWeek, fetchText: FetchText): Promise<PendingItem[]> {
  switch (source.kind) {
    case 'feed':
      return fromFeed(source, week, fetchText);
    case 'sitemap':
      return fromSitemap(source, week, fetchText);
    case 'software-lead-weekly':
      return fromSoftwareLeadWeekly(source, week, fetchText);
    case 'hacker-news':
      return fromHackerNews(source, week, fetchText);
  }
}
