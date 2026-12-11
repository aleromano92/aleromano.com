import { describe, expect, it } from 'vitest';
import { cased, emptyShelves, localReference, shelve, wordSpans } from './atlas';

describe('packing pictures on the sheet', () => {
  it('lines them up on a shelf with a gutter between them', () => {
    const shelves = emptyShelves(100);

    expect(shelve(shelves, 30, 10)).toEqual({ x: 2, y: 2 });
    expect(shelve(shelves, 30, 20)).toEqual({ x: 34, y: 2 });
  });

  it('starts a new shelf below the tallest picture when the row is full', () => {
    const shelves = emptyShelves(100);
    shelve(shelves, 30, 10);
    shelve(shelves, 30, 20);
    shelve(shelves, 30, 5);

    expect(shelve(shelves, 30, 10)).toEqual({ x: 2, y: 24 });
  });

  it('refuses a picture when the sheet is full or the picture too wide', () => {
    const shelves = emptyShelves(100);

    expect(shelve(shelves, 98, 10)).toBeNull();
    expect(shelve(shelves, 90, 90)).toEqual({ x: 2, y: 2 });
    expect(shelve(shelves, 90, 10)).toBeNull();
  });
});

describe('reading text the way the page shows it', () => {
  it('finds where each word starts and ends', () => {
    expect(wordSpans('  not even  light ')).toEqual([[2, 5], [6, 10], [12, 17]]);
    expect(wordSpans('   ')).toEqual([]);
  });

  it('applies the letter case the style asks for', () => {
    expect(cased('Signal lost', 'uppercase')).toBe('SIGNAL LOST');
    expect(cased('Signal LOST', 'lowercase')).toBe('signal lost');
    expect(cased('signal lost', 'capitalize')).toBe('Signal Lost');
    expect(cased('Signal lost', 'none')).toBe('Signal lost');
  });

  it('points a paint reference at the copy of the drawing instead of the page', () => {
    expect(localReference('url("https://example.com/404#glow")')).toBe('url(#glow)');
    expect(localReference("url('#glow')")).toBe('url(#glow)');
    expect(localReference('rgb(255, 200, 70)')).toBe('rgb(255, 200, 70)');
  });
});
