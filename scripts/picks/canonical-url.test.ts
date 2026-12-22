import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { canonicalizeUrl } from './canonical-url.ts';

describe('canonicalizeUrl', () => {
  it('strips utm and click-id tracking parameters', () => {
    expect(
      canonicalizeUrl('https://leaddev.com/culture/post?utm_source=newsletter&utm_medium=email&fbclid=abc&gclid=x&id=7'),
    ).toBe('https://leaddev.com/culture/post?id=7');
  });

  it('strips mailing-list and referral parameters', () => {
    expect(canonicalizeUrl('https://example.com/a?mc_cid=1&mc_eid=2&ref=hn&ref_src=twsrc&_hsenc=x&_hsmi=y&mkt_tok=z')).toBe(
      'https://example.com/a',
    );
  });

  it('strips Substack subscriber parameters, including the referral id on substack.com', () => {
    expect(
      canonicalizeUrl('https://addyo.substack.com/p/post?r=2abc&publication_id=1&post_id=2&isFreemail=true&triedRedirect=true'),
    ).toBe('https://addyo.substack.com/p/post');
  });

  it('keeps a parameter named r outside Substack, where it may be meaningful', () => {
    expect(canonicalizeUrl('https://example.com/search?r=42')).toBe('https://example.com/search?r=42');
  });

  it('strips the share parameters on X links', () => {
    expect(canonicalizeUrl('https://x.com/someone/status/123?s=20&t=abcdef')).toBe('https://x.com/someone/status/123');
    expect(canonicalizeUrl('https://twitter.com/someone/status/123?s=46')).toBe('https://twitter.com/someone/status/123');
  });

  it('drops the fragment and lowercases the host', () => {
    expect(canonicalizeUrl('https://Example.COM/Path#section')).toBe('https://example.com/Path');
  });

  it('upgrades nothing and invents nothing: http stays http', () => {
    expect(canonicalizeUrl('http://charity.wtf/2026/10/08/post/')).toBe('http://charity.wtf/2026/10/08/post/');
  });

  it.each(['javascript:alert(1)', 'mailto:me@example.com', 'not a url', '', 'ftp://example.com/x'])(
    'rejects %s',
    (raw) => {
      expect(canonicalizeUrl(raw)).toBeNull();
    },
  );

  it('trims surrounding whitespace that feeds sometimes carry', () => {
    expect(canonicalizeUrl('  https://example.com/a \n')).toBe('https://example.com/a');
  });

  it('is idempotent', () => {
    fc.assert(
      fc.property(fc.webUrl({ withQueryParameters: true, withFragments: true }), (url) => {
        const once = canonicalizeUrl(url);
        if (once !== null) expect(canonicalizeUrl(once)).toBe(once);
      }),
    );
  });
});
