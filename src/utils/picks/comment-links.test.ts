import { describe, it, expect } from 'vitest';
import { commentLinks, commentSegments, linkTarget } from './comment-links';

describe('commentSegments', () => {
  it('keeps a comment without links as one piece of text', () => {
    expect(commentSegments('Worth it.')).toEqual([{ text: 'Worth it.' }]);
  });

  it('turns Markdown links into linked text', () => {
    expect(commentSegments('I wrote [about ownership](https://aleromano.com/posts/3-career-tips) before. [Again](https://x.dev/a).')).toEqual([
      { text: 'I wrote ' },
      { text: 'about ownership', href: 'https://aleromano.com/posts/3-career-tips' },
      { text: ' before. ' },
      { text: 'Again', href: 'https://x.dev/a' },
      { text: '.' },
    ]);
  });

  it.each([
    ['a script URL', '[click](javascript:alert(1))'],
    ['plain HTTP', '[click](http://example.com)'],
    ['a relative path', '[click](/posts/x)'],
    ['the reversed syntax', '(click)[https://example.com]'],
  ])('leaves %s as text', (_, text) => {
    expect(commentSegments(text)).toEqual([{ text }]);
  });
});

describe('commentLinks', () => {
  it('lists the URLs a comment links to, in order', () => {
    expect(commentLinks('[a](https://x.dev/a) and [b](https://x.dev/b)')).toEqual(['https://x.dev/a', 'https://x.dev/b']);
  });
});

describe('linkTarget', () => {
  it('reads a page of this site in either language as the same target', () => {
    expect(linkTarget('https://aleromano.com/it/posts/3-career-tips')).toBe(linkTarget('https://aleromano.com/posts/3-career-tips'));
  });

  it('leaves other sites alone', () => {
    expect(linkTarget('https://example.com/it/x')).toBe('https://example.com/it/x');
  });
});
