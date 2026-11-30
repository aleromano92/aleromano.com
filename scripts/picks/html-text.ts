import { parseHTML } from 'linkedom';

const BLOCK_BOUNDARY = /<\/(?:p|div|li|ul|ol|h[1-6]|blockquote|section|article|tr|td|th|figure|figcaption|pre)>|<br\s*\/?>/gi;

export function htmlToText(html: string): string {
  if (html.trim() === '') return '';
  const spaced = html.replace(BLOCK_BOUNDARY, (tag) => `${tag} `);
  const { document } = parseHTML(`<!doctype html><html><body>${spaced}</body></html>`);
  for (const element of document.querySelectorAll('script, style, noscript, template')) element.remove();
  return (document.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

export function truncateWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  return words.length <= maxWords ? text.trim() : `${words.slice(0, maxWords).join(' ')} …`;
}
