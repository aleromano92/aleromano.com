import { describe, it, expect } from 'vitest';
import { extractArticle } from './article.ts';

const paragraph = (n: number) =>
  `<p>Paragraph ${n} explains how engineering leaders can run calmer incident reviews, keep ownership clear and avoid blame while the team learns from what went wrong.</p>`;

const page = (head: string, body: string) =>
  `<!doctype html><html><head><title>Fallback title</title>${head}</head><body><nav>Home About Subscribe</nav><article><h1>Calm incident reviews</h1>${body}</article><footer>© 2026</footer></body></html>`;

describe('extractArticle', () => {
  it('keeps the readable article text and drops the page chrome', () => {
    const article = extractArticle(page('', Array.from({ length: 8 }, (_, i) => paragraph(i)).join('')));
    expect(article.text).toContain('Paragraph 0 explains');
    expect(article.text).toContain('Paragraph 7 explains');
    expect(article.text).not.toContain('Subscribe');
    expect(article.wordCount).toBeGreaterThan(150);
  });

  it('reads the publication date from the article meta tag', () => {
    const article = extractArticle(
      page('<meta property="article:published_time" content="2026-11-25T08:00:00Z">', paragraph(1)),
    );
    expect(article.publishedAt?.toISOString()).toBe('2026-11-25T08:00:00.000Z');
  });

  it('falls back to the JSON-LD datePublished', () => {
    const jsonLd = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","datePublished":"2026-11-26"}</script>`;
    expect(extractArticle(page(jsonLd, paragraph(1))).publishedAt?.toISOString()).toBe(
      '2026-11-26T00:00:00.000Z',
    );
  });

  it('falls back to the first <time datetime> element', () => {
    const body = `<time datetime="2025-04-24">April 2025</time>${paragraph(1)}<time datetime="2026-01-01">later</time>`;
    expect(extractArticle(page('', body)).publishedAt?.toISOString()).toBe('2025-04-24T00:00:00.000Z');
  });

  it('ignores <time> elements without a machine-readable datetime', () => {
    expect(extractArticle(page('', `<time class="x">Oct 9, 2026</time>${paragraph(1)}`)).publishedAt).toBeNull();
  });

  it('survives malformed JSON-LD and missing dates', () => {
    const broken = `<script type="application/ld+json">{not json</script>`;
    expect(extractArticle(page(broken, paragraph(1))).publishedAt).toBeNull();
  });

  it('prefers the og:title over the document title', () => {
    const article = extractArticle(page('<meta property="og:title" content="Calm incident reviews">', paragraph(1)));
    expect(article.title).toBe('Calm incident reviews');
  });

  it('returns empty text for a page with nothing readable', () => {
    const article = extractArticle('<html><head><title>Empty</title></head><body></body></html>');
    expect(article.text).toBe('');
    expect(article.wordCount).toBe(0);
    expect(article.title).toBe('Empty');
  });
});
