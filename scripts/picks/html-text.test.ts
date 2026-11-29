import { describe, it, expect } from 'vitest';
import { htmlToText, truncateWords, countWords } from './html-text.ts';

describe('htmlToText', () => {
  it('keeps words of adjacent blocks apart', () => {
    expect(htmlToText('<p>One.</p><p>Two.</p><ul><li>a</li><li>b</li></ul><h2>Three</h2>x<br>y')).toBe(
      'One. Two. a b Three x y',
    );
  });

  it('decodes entities and collapses whitespace', () => {
    expect(htmlToText('Tom &amp; Jerry&nbsp;&mdash;\n\n  <b>friends</b>&#39;')).toBe("Tom & Jerry — friends'");
  });

  it('drops scripts, styles and noscript blocks', () => {
    expect(htmlToText('<style>p{}</style><p>Text</p><script>alert(1)</script><noscript>enable js</noscript>')).toBe('Text');
  });

  it('handles plain text and empty input', () => {
    expect(htmlToText('just text')).toBe('just text');
    expect(htmlToText('')).toBe('');
  });
});

describe('countWords', () => {
  it('counts whitespace-separated words', () => {
    expect(countWords('one two  three\nfour')).toBe(4);
    expect(countWords('   ')).toBe(0);
  });
});

describe('truncateWords', () => {
  it('keeps short text as is', () => {
    expect(truncateWords('a b c', 5)).toBe('a b c');
  });

  it('cuts long text and marks the cut', () => {
    expect(truncateWords('a b c d e', 3)).toBe('a b c …');
  });
});
