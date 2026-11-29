import { parseHTML } from 'linkedom';
import { canonicalizeUrl } from './canonical-url.ts';

export interface SoftwareLeadWeeklyItem {
  title: string;
  url: string;
  readingMinutes: number | null;
  blurb: string;
}

export interface SoftwareLeadWeeklyIssue {
  publishedAt: Date | null;
  items: SoftwareLeadWeeklyItem[];
}

const TITLE_DATE = /Issue #\d+, (\d{1,2})(?:st|nd|rd|th)? ([A-Za-z]+) (\d{4})/;
const READING_TIME = /^\s*(\d+) minutes? read\.\s*/;

function issueDate(title: string): Date | null {
  const match = TITLE_DATE.exec(title);
  if (match === null) return null;
  const date = new Date(`${match[2]} ${match[1]}, ${match[3]} 00:00:00 UTC`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isReadMarker(node: Node): boolean {
  return node.nodeName === 'B' && node.textContent?.trim() === 'Read';
}

function textAfter(anchor: Element): string {
  const parts: string[] = [];
  for (let node = anchor.nextSibling; node !== null && !isReadMarker(node); node = node.nextSibling) {
    parts.push(node.nodeName === 'BR' ? ' ' : (node.textContent ?? ''));
  }
  return parts.join('').replace(/\s+/g, ' ').trim();
}

function toItem(anchor: Element): SoftwareLeadWeeklyItem | null {
  const url = canonicalizeUrl(anchor.getAttribute('href') ?? '');
  if (url === null) return null;
  const rest = textAfter(anchor);
  const minutes = READING_TIME.exec(rest);
  return {
    title: (anchor.textContent ?? '').trim(),
    url,
    readingMinutes: minutes === null ? null : Number(minutes[1]),
    blurb: rest.replace(READING_TIME, '').replace(/\s+([.,;:!?])/g, '$1'),
  };
}

export function parseIssue(html: string): SoftwareLeadWeeklyIssue {
  const { document } = parseHTML(html);
  const items = [...document.querySelectorAll('a.post-title')]
    .map(toItem)
    .filter((item): item is SoftwareLeadWeeklyItem => item !== null);
  return { publishedAt: issueDate(document.title ?? ''), items };
}

export function latestIssueNumber(homepageHtml: string): number | null {
  const numbers = [...homepageHtml.matchAll(/href="\/issues\/(\d+)"/g)].map((match) => Number(match[1]));
  return numbers.length === 0 ? null : Math.max(...numbers);
}
