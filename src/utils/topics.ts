import type { SupportedLanguage } from '../types/i18n';
import { getLocalizedPathname } from './i18n';

export interface TopicCount {
  topic: string;
  count: number;
}

interface Tagged {
  data: { tags: string[] };
}

export function countTopics(posts: readonly Tagged[]): TopicCount[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const topic of post.data.tags) {
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }
  return [...counts].map(([topic, count]) => ({ topic, count }));
}

function byName(a: TopicCount, b: TopicCount): number {
  return a.topic.localeCompare(b.topic, 'en', { sensitivity: 'base' });
}

export function alphabeticalTopics(topics: readonly TopicCount[]): TopicCount[] {
  return [...topics].sort(byName);
}

export function mostUsedTopics(topics: readonly TopicCount[], limit: number, selected?: string): TopicCount[] {
  const ranked = [...topics].sort((a, b) => b.count - a.count || byName(a, b));
  const top = ranked.slice(0, limit);
  const chosen = ranked.find((entry) => entry.topic === selected);
  return chosen && !top.includes(chosen) ? [...top, chosen] : top;
}

export function topicUrl(topic: string, language: SupportedLanguage): string {
  return getLocalizedPathname(`/posts/tags/${encodeURIComponent(topic)}`, language);
}

export function topicsIndexUrl(language: SupportedLanguage): string {
  return getLocalizedPathname('/posts/tags', language);
}
