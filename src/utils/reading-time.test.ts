import { describe, it, expect } from 'vitest';
import { getMarkdownReadingTime, minutesToRead, stripHtmlToPlainText, stripMarkdownToPlainText } from './reading-time';

const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');

describe('stripHtmlToPlainText', () => {
  it('removes HTML tags', () => {
    expect(stripHtmlToPlainText('<p>Hello <strong>world</strong></p>')).toBe('Hello world');
  });

  it('keeps characters that Markdown would treat as syntax, since the input is already rendered', () => {
    expect(stripHtmlToPlainText('<p>C# and snake_case, `ticks` ~tilde~ *star*</p>')).toBe(
      'C# and snake_case, `ticks` ~tilde~ *star*'
    );
    expect(stripHtmlToPlainText('<pre><code>arr[0](x) and ![a](b) and [[c]]</code></pre>')).toBe(
      'arr[0](x) and ![a](b) and [[c]]'
    );
  });

  it('keeps the text of links and drops images without leaving gaps', () => {
    expect(stripHtmlToPlainText('see <a href="https://example.com">the docs</a> now')).toBe('see the docs now');
    expect(stripHtmlToPlainText('before <img src="/img.png" alt="alt text"> after')).toBe('before after');
  });

  it('decodes named and numeric entities once', () => {
    expect(stripHtmlToPlainText('Tom &amp; Jerry &lt;div&gt; &quot;q&quot; &#39;s&#x27; &#x3C;&#60;')).toBe(
      'Tom & Jerry <div> "q" \'s\' <<'
    );
    expect(stripHtmlToPlainText('&amp;lt; stays &amp;lt;')).toBe('&lt; stays &lt;');
  });

  it('leaves unknown or invalid entities as written', () => {
    expect(stripHtmlToPlainText('&bogus; &#0; &#x110000;')).toBe('&bogus; &#0; &#x110000;');
  });

  it('drops the content of script and style elements', () => {
    expect(stripHtmlToPlainText('a<script>const x = "<p>";</script> b <style>p { color: red }</style>c')).toBe('a b c');
  });

  it('collapses all whitespace, non-breaking spaces included, and trims', () => {
    expect(stripHtmlToPlainText('  a&nbsp;&nbsp;b\n\n<br>c  ')).toBe('a b c');
  });
});


describe('minutesToRead', () => {
  it('rounds up at 195 words a minute, with a floor of one minute', () => {
    expect(minutesToRead(0)).toBe(1);
    expect(minutesToRead(195)).toBe(1);
    expect(minutesToRead(196)).toBe(2);
    expect(minutesToRead(600)).toBe(4);
  });
});

describe('stripMarkdownToPlainText', () => {
    it('keeps the text of a link and drops its address', () => {
        expect(stripMarkdownToPlainText('Read [my post](https://example.com/a-long-address) now')).toBe('Read my post now');
    });

    it('drops images', () => {
        expect(stripMarkdownToPlainText('Before ![a photo](./photo.jpg) after')).toBe('Before after');
    });

    it('drops markup characters and HTML tags', () => {
        expect(stripMarkdownToPlainText('## A **bold** `claim`\n> quoted <br/> text')).toBe('A bold claim quoted text');
    });
});

describe('getMarkdownReadingTime', () => {
    it('counts the words a visitor reads', () => {
        expect(getMarkdownReadingTime(Array(195).fill('word').join(' '))).toBe(1);
        expect(getMarkdownReadingTime(Array(196).fill('word').join(' '))).toBe(2);
    });

    it('does not count link addresses as words', () => {
        const links = Array(195).fill('[word](https://example.com/some/long/address with spaces)').join(' ');
        expect(getMarkdownReadingTime(links)).toBe(1);
    });

    it('never goes below one minute', () => {
        expect(getMarkdownReadingTime('')).toBe(1);
    });
});
