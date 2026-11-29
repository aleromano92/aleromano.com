import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { issueFeedContent, issueFeedDescription } from '../../utils/picks/feed';
import { formatIssueRange, getIssueUrl, issueTitle, sortNewestFirst } from '../../utils/picks/issues';
import { getPicksTranslations } from '../../utils/picks/translations';

export async function GET(context: APIContext) {
  const t = getPicksTranslations('en');
  const site = context.site ?? new URL('https://aleromano.com');
  const issues = sortNewestFirst(await getCollection('picks'));

  return rss({
    title: `${t.pageTitle} | Alessandro Romano`,
    description: t.pageDescription,
    site,
    items: issues.map((entry) => ({
      title: `${issueTitle(entry.data.issue)} · ${formatIssueRange(entry.data.from, entry.data.to, 'en')}`,
      pubDate: entry.data.pubDate,
      link: new URL(getIssueUrl(entry.id, 'en'), site).href,
      description: issueFeedDescription(entry.data),
      content: issueFeedContent(entry.data, 'en'),
    })),
    customData: '<language>en-us</language>',
  });
}

export const prerender = true;
