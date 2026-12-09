import { describe, expect, it } from 'vitest';
import { currentSection } from './toc';

const sections = [
  { id: 'one', top: -400 },
  { id: 'two', top: 60 },
  { id: 'three', top: 900 },
];

describe('currentSection', () => {
  it('is the last heading above the line under the header', () => {
    expect(currentSection(sections, 96, false)).toBe('two');
    expect(currentSection(sections, 40, false)).toBe('one');
  });

  it('counts a heading exactly on the line', () => {
    expect(currentSection(sections, 60, false)).toBe('two');
  });

  it('is empty before the first heading', () => {
    expect(currentSection([{ id: 'one', top: 500 }], 96, false)).toBe('');
  });

  it('is the last section when the page is scrolled to its end', () => {
    expect(currentSection(sections, 96, true)).toBe('three');
  });

  it('is empty when the post has no sections', () => {
    expect(currentSection([], 96, true)).toBe('');
  });
});
