import { describe, it, expect } from 'vitest';
import { issueFeedContent, issueFeedDescription, issueLlmsLine } from './feed';
import type { PublishedIssue as Issue } from './schema';

const issue: Issue = {
  issue: 2,
  from: new Date('2026-11-24'),
  to: new Date('2026-11-30'),
  pubDate: new Date('2026-12-01'),
  mustRead: [
    { title: 'Calm <reviews> & you', url: 'https://leaddev.com/calm?a=1&b=2', source: 'LeadDev', comment: 'Read "this" <now>.', commentIt: 'Leggi "questo".' },
    { title: 'Second', url: 'https://example.com/2', source: 'Example', comment: 'Two.', commentIt: 'Due.', paywalled: true, via: 'Software Lead Weekly' },
  ],
  niceToRead: [],
  bonus: { title: 'Bonus', url: 'https://anthropic.com/b', source: 'Anthropic', comment: 'Outside.', commentIt: 'Fuori.' },
};

describe('issueFeedContent', () => {
  const html = issueFeedContent(issue, 'en');

  it('renders each tier with its picks', () => {
    expect(html).toContain('<h2>Must read</h2>');
    expect(html).toContain('<h2>Bonus</h2>');
    expect(html).not.toContain('Nice to read');
  });

  it('escapes every piece of text and attribute', () => {
    expect(html).toContain('<a href="https://leaddev.com/calm?a=1&amp;b=2">Calm &lt;reviews&gt; &amp; you</a>');
    expect(html).toContain('Read &quot;this&quot; &lt;now&gt;.');
    expect(html).not.toContain('<now>');
  });

  it('links what the comment links to, escaped like the rest', () => {
    const linked = issueFeedContent(
      { ...issue, mustRead: [{ ...issue.mustRead[0], comment: 'See [my <post>](https://aleromano.com/posts/a?b=1&c=2).' }] },
      'en',
    );
    expect(linked).toContain('<p>See <a href="https://aleromano.com/posts/a?b=1&amp;c=2">my &lt;post&gt;</a>.</p>');
  });

  it('credits the source, the aggregator and flags paywalls', () => {
    expect(html).toContain('Example · via Software Lead Weekly · Paywalled');
  });

  it('ends with the disclosure', () => {
    expect(html.trim().endsWith('<p><em>AI does the first pass; I read every pick before it goes here.</em></p>')).toBe(true);
  });
});

describe('issueFeedDescription', () => {
  it('lists the must-read titles', () => {
    expect(issueFeedDescription(issue)).toBe('Calm <reviews> & you · Second');
  });

  it('falls back to every pick when there is no must read', () => {
    expect(issueFeedDescription({ ...issue, mustRead: [] })).toBe('Bonus');
  });
});

describe('issueLlmsLine', () => {
  it('links the issue with its range and must reads', () => {
    expect(issueLlmsLine('2026-w49', issue)).toMatch(
      /^- \[Weekly Picks #2 \(24\s*–\s*30 Nov 2026\)\]\(\/picks\/2026-w49\): Calm <reviews> & you · Second$/,
    );
  });
});
