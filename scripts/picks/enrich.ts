import { extractArticle } from './article.ts';
import type { Article } from './article.ts';
import { MIN_FULL_TEXT_WORDS } from './candidates.ts';
import type { RawItem } from './candidates.ts';
import { countWords } from './html-text.ts';
import type { FetchText, PendingItem } from './source-items.ts';
import { isWithinWeek } from './week.ts';
import type { IssueWeek } from './week.ts';

const UNREADABLE_HOSTS = /(^|\.)(x\.com|twitter\.com|youtube\.com|youtu\.be|linkedin\.com|docs\.google\.com)$/;
const ARTICLE_CONCURRENCY = 6;

export async function mapWithConcurrency<T, R>(items: readonly T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function needsArticle(item: PendingItem): boolean {
  if (item.needsPublishedDate === true) return true;
  return countWords(item.text) < MIN_FULL_TEXT_WORDS && !UNREADABLE_HOSTS.test(new URL(item.url).hostname);
}

async function fetchArticle(url: string, fetchText: FetchText): Promise<Article | null> {
  try {
    return extractArticle(await fetchText(url));
  } catch {
    return null;
  }
}

function withArticle(pending: PendingItem, article: Article | null, week: IssueWeek): RawItem | null {
  const { needsPublishedDate, ...item } = pending;
  if (needsPublishedDate === true && (article?.publishedAt == null || !isWithinWeek(article.publishedAt, week))) return null;
  if (article === null) return item;
  return {
    ...item,
    title: item.title || article.title,
    publishedAt: item.publishedAt ?? article.publishedAt,
    text: article.wordCount > countWords(item.text) ? article.text : item.text,
  };
}

export async function enrichItems(items: readonly PendingItem[], week: IssueWeek, fetchText: FetchText): Promise<RawItem[]> {
  const enriched = await mapWithConcurrency(items, ARTICLE_CONCURRENCY, async (item) => {
    const article = needsArticle(item) ? await fetchArticle(item.url, fetchText) : null;
    return withArticle(item, article, week);
  });
  return enriched.filter((item): item is RawItem => item !== null);
}
