import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';
import { countWords, htmlToText } from './html-text.ts';

export interface Article {
  title: string;
  text: string;
  wordCount: number;
  publishedAt: Date | null;
}

type HtmlDocument = ReturnType<typeof parseHTML>['document'];

function metaContent(document: HtmlDocument, property: string): string | null {
  const element = document.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
  const content = element?.getAttribute('content')?.trim();
  return content ? content : null;
}

function findDatePublished(node: unknown): string | null {
  if (Array.isArray(node)) return node.map(findDatePublished).find((date) => date !== null) ?? null;
  if (node === null || typeof node !== 'object') return null;
  const record = node as Record<string, unknown>;
  if (typeof record.datePublished === 'string') return record.datePublished;
  return findDatePublished(record['@graph']);
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function jsonLdDate(document: HtmlDocument): string | null {
  const scripts = [...document.querySelectorAll('script[type="application/ld+json"]')];
  return scripts.map((script) => findDatePublished(parseJson(script.textContent ?? ''))).find((date) => date !== null) ?? null;
}

function timeElementDate(document: HtmlDocument): string | null {
  return document.querySelector('time[datetime]')?.getAttribute('datetime')?.trim() || null;
}

function toDate(raw: string | null): Date | null {
  if (raw === null) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

function readableText(document: HtmlDocument): string {
  const parsed = new Readability(document as unknown as Document).parse();
  return htmlToText(parsed?.content ?? '');
}

export function extractArticle(html: string): Article {
  const { document } = parseHTML(html);
  const title = metaContent(document, 'og:title') ?? document.title?.trim() ?? '';
  const publishedAt = toDate(
    metaContent(document, 'article:published_time') ?? jsonLdDate(document) ?? timeElementDate(document),
  );
  const text = readableText(document);
  return { title, text, wordCount: countWords(text), publishedAt };
}
