import { describe, expect, it } from 'vitest';
import { fallDelay, spelledAddress, stretchedLetter } from './fall';

describe('the address falling into the hole', () => {
  it('is spelled whole when short and cut with an ellipsis when long', () => {
    expect(spelledAddress('/posts/lost')).toBe('/posts/lost');
    expect(spelledAddress('/'.padEnd(30, 'a'))).toHaveLength(30);
    expect(spelledAddress('/'.padEnd(30, 'a')).endsWith('a')).toBe(true);
    expect(spelledAddress('/'.padEnd(31, 'a'))).toBe(`${'/'.padEnd(29, 'a')}…`);
  });

  it('lets the last character fall first, 70ms apart, after 0.8 seconds', () => {
    expect(fallDelay(4, 5)).toBe(800);
    expect(fallDelay(3, 5)).toBe(870);
    expect(fallDelay(0, 5)).toBe(1080);
  });
});

describe('the last signal line', () => {
  it('spreads and fades its letters more and more towards the end', () => {
    expect(stretchedLetter(0, 11)).toEqual({ letterSpacing: '0.000em', opacity: '1.000', burn: '0.000' });
    expect(stretchedLetter(10, 11)).toEqual({ letterSpacing: '0.900em', opacity: '0.180', burn: '1.000' });
    expect(stretchedLetter(5, 11)).toEqual({
      letterSpacing: `${(0.5 ** 2.4 * 0.9).toFixed(3)}em`,
      opacity: (1 - 0.82 * 0.5 ** 1.6).toFixed(3),
      burn: (0.5 ** 1.4).toFixed(3),
    });
  });

  it('leaves a single character as it is', () => {
    expect(stretchedLetter(0, 1)).toEqual({ letterSpacing: '0.000em', opacity: '1.000', burn: '0.000' });
  });
});
