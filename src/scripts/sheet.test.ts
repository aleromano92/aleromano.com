import { describe, expect, it } from 'vitest';
import { renderAnswer } from './sheet';

describe('renderAnswer', () => {
  it('turns the Markdown of an answer into HTML without gaps between blocks', () => {
    expect(renderAnswer('First point.\n\n- one\n- two\n')).toBe('<p>First point.</p><ul><li>one</li><li>two</li></ul>');
  });

  it('drops raw HTML from the answer', () => {
    expect(renderAnswer('Safe <script>alert(1)</script> text')).toBe('<p>Safe alert(1) text</p>');
    expect(renderAnswer('<img src=x onerror=alert(1)>')).toBe('');
  });

  it('keeps a line break inside a paragraph', () => {
    expect(renderAnswer('one\ntwo')).toBe('<p>one\ntwo</p>');
  });
});
