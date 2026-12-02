import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { deckOutDir, slidevBuildArgs } from './build';

const clientDir = path.join('dist', 'client');

describe('deckOutDir', () => {
  it('places each deck at its public URL inside the client build', () => {
    expect(deckOutDir({ blogPostSlug: 'about-this-site', language: 'en' }, clientDir)).toBe(
      path.resolve('dist/client/posts/about-this-site/present'),
    );
    expect(deckOutDir({ blogPostSlug: 'about-this-site', language: 'it' }, clientDir)).toBe(
      path.resolve('dist/client/it/posts/about-this-site/present'),
    );
  });
});

describe('slidevBuildArgs', () => {
  it('builds the deck with its URL as the base path', () => {
    const deck = { file: 'presentations/3-career-tips.md', blogPostSlug: '3-career-tips', language: 'en' as const };
    expect(slidevBuildArgs(deck, clientDir)).toEqual([
      'build',
      'presentations/3-career-tips.md',
      '--base',
      '/posts/3-career-tips/present/',
      '--out',
      path.resolve('dist/client/posts/3-career-tips/present'),
    ]);
  });
});
