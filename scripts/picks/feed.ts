import { XMLParser } from 'fast-xml-parser';
import { canonicalizeUrl } from './canonical-url.ts';
import { htmlToText } from './html-text.ts';

export interface FeedItem {
  title: string;
  url: string;
  publishedAt: Date | null;
  summary: string;
  contentText: string;
}

type XmlNode = string | number | { [key: string]: unknown } | undefined;
type XmlRecord = Record<string, XmlNode | XmlNode[]>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseTagValue: false,
  trimValues: true,
  isArray: (name) => name === 'item' || name === 'entry' || name === 'link',
});

function textOf(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (node !== null && typeof node === 'object' && '#text' in node) return textOf((node as XmlRecord)['#text']);
  return '';
}

function linkOf(links: unknown): string | null {
  const candidates = Array.isArray(links) ? links : [links];
  for (const link of candidates) {
    if (typeof link === 'string') return link;
    const record = link as Record<string, unknown> | undefined;
    const rel = record?.['@_rel'];
    if (record && (rel === undefined || rel === 'alternate')) return textOf(record['@_href']) || textOf(record);
  }
  return null;
}

function dateOf(...values: unknown[]): Date | null {
  const raw = values.map(textOf).find((value) => value !== '');
  if (raw === undefined) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toItem(entry: XmlRecord): FeedItem | null {
  const url = canonicalizeUrl(linkOf(entry.link) ?? '');
  if (url === null) return null;
  return {
    title: htmlToText(textOf(entry.title)),
    url,
    publishedAt: dateOf(entry.pubDate, entry.published, entry['dc:date'], entry.updated),
    summary: htmlToText(textOf(entry.description ?? entry.summary)),
    contentText: htmlToText(textOf(entry['content:encoded'] ?? entry.content)),
  };
}

function entriesOf(document: Record<string, any>): XmlRecord[] {
  return document.rss?.channel?.item ?? document['rdf:RDF']?.item ?? document.feed?.entry ?? [];
}

export function parseFeed(xml: string): FeedItem[] {
  const document = parser.parse(xml) as Record<string, any>;
  return entriesOf(document)
    .map(toItem)
    .filter((item): item is FeedItem => item !== null);
}
