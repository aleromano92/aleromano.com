import { XMLParser } from 'fast-xml-parser';
import { canonicalizeUrl } from './canonical-url.ts';

export interface SitemapEntry {
  url: string;
  lastModified: Date | null;
}

const parser = new XMLParser({ parseTagValue: false, trimValues: true, isArray: (name) => name === 'url' });

function toDate(raw: unknown): Date | null {
  if (typeof raw !== 'string' || raw === '') return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseSitemap(xml: string, pathPrefixes: readonly string[]): SitemapEntry[] {
  const document = parser.parse(xml) as { urlset?: { url?: Array<{ loc?: string; lastmod?: string }> } };
  const entries: SitemapEntry[] = [];
  for (const entry of document.urlset?.url ?? []) {
    const url = canonicalizeUrl(entry.loc ?? '');
    if (url === null || !pathPrefixes.some((prefix) => new URL(url).pathname.startsWith(prefix))) continue;
    entries.push({ url, lastModified: toDate(entry.lastmod) });
  }
  return entries;
}
