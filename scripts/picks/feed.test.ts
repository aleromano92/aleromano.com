import { describe, it, expect } from 'vitest';
import { parseFeed } from './feed.ts';

const substackRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" version="2.0">
  <channel>
    <title><![CDATA[The Pragmatic Engineer]]></title>
    <item>
      <title><![CDATA[Inside a platform team &amp; its on-call]]></title>
      <description><![CDATA[How one team <b>halved</b> pages.]]></description>
      <link>https://newsletter.pragmaticengineer.com/p/platform-on-call</link>
      <pubDate>Wed, 25 Nov 2026 17:31:32 GMT</pubDate>
      <content:encoded><![CDATA[<p>Full <em>text</em> here.</p><p>Second paragraph.</p>]]></content:encoded>
    </item>
    <item>
      <title>Only item without content</title>
      <link>https://newsletter.pragmaticengineer.com/p/second</link>
      <pubDate>Tue, 24 Nov 2026 19:16:38 GMT</pubDate>
    </item>
  </channel>
</rss>`;

const atom = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Martin Fowler</title>
  <entry>
    <title type="html">Refactoring &lt;em&gt;with&lt;/em&gt; agents</title>
    <link rel="alternate" type="text/html" href="https://martinfowler.com/articles/agents.html"/>
    <link rel="replies" href="https://martinfowler.com/comments"/>
    <published>2026-11-26T09:00:00-05:00</published>
    <updated>2026-11-27T09:00:00-05:00</updated>
    <summary type="html">A &lt;b&gt;short&lt;/b&gt; summary</summary>
    <content type="html">&lt;p&gt;The whole article.&lt;/p&gt;</content>
  </entry>
  <entry>
    <title>Only updated</title>
    <link href="https://martinfowler.com/bliki/Only.html"/>
    <updated>2026-11-20T10:00:00Z</updated>
  </entry>
</feed>`;

describe('parseFeed — RSS 2.0', () => {
  const items = parseFeed(substackRss);

  it('reads every item', () => {
    expect(items).toHaveLength(2);
  });

  it('decodes titles and links', () => {
    expect(items[0].title).toBe('Inside a platform team & its on-call');
    expect(items[0].url).toBe('https://newsletter.pragmaticengineer.com/p/platform-on-call');
  });

  it('parses the publication date', () => {
    expect(items[0].publishedAt?.toISOString()).toBe('2026-11-25T17:31:32.000Z');
  });

  it('turns the summary and full content into plain text', () => {
    expect(items[0].summary).toBe('How one team halved pages.');
    expect(items[0].contentText).toBe('Full text here. Second paragraph.');
  });

  it('leaves missing fields empty instead of failing', () => {
    expect(items[1].summary).toBe('');
    expect(items[1].contentText).toBe('');
  });
});

describe('parseFeed — Atom', () => {
  const items = parseFeed(atom);

  it('uses the alternate link and the published date', () => {
    expect(items[0].url).toBe('https://martinfowler.com/articles/agents.html');
    expect(items[0].publishedAt?.toISOString()).toBe('2026-11-26T14:00:00.000Z');
  });

  it('decodes escaped HTML in titles, summaries and content', () => {
    expect(items[0].title).toBe('Refactoring with agents');
    expect(items[0].summary).toBe('A short summary');
    expect(items[0].contentText).toBe('The whole article.');
  });

  it('falls back to the updated date and a link without rel', () => {
    expect(items[1].url).toBe('https://martinfowler.com/bliki/Only.html');
    expect(items[1].publishedAt?.toISOString()).toBe('2026-11-20T10:00:00.000Z');
  });
});

describe('parseFeed — robustness', () => {
  it('returns an empty list for a document that is not a feed', () => {
    expect(parseFeed('<html><body>Not found</body></html>')).toEqual([]);
  });

  it('drops items without a usable link', () => {
    const rss = `<rss><channel><item><title>No link</title></item><item><title>Bad</title><link>javascript:alert(1)</link></item></channel></rss>`;
    expect(parseFeed(rss)).toEqual([]);
  });

  it('keeps an item with an unparseable date but marks the date unknown', () => {
    const rss = `<rss><channel><item><title>T</title><link>https://a.com/x</link><pubDate>someday</pubDate></item></channel></rss>`;
    expect(parseFeed(rss)[0].publishedAt).toBeNull();
  });

  it('reads the Dublin Core date some feeds use instead of pubDate', () => {
    const rss = `<rss xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><item><title>T</title><link>https://a.com/x</link><dc:date>2026-11-25T08:00:00Z</dc:date></item></channel></rss>`;
    expect(parseFeed(rss)[0].publishedAt?.toISOString()).toBe('2026-11-25T08:00:00.000Z');
  });
});
