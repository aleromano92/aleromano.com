import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { listDecks, readHeadmatter } from './decks';

function deckDir(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'decks-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(path.join(dir, name), content);
  return dir;
}

const deck = (headmatter: string) => `---\n${headmatter}\n---\n\n# First slide\n\n---\nlayout: center\n---\n\n# Second slide\n`;

describe('readHeadmatter', () => {
  it('parses only the first frontmatter block', () => {
    expect(readHeadmatter(deck('title: Hello\nlanguage: en'))).toEqual({ title: 'Hello', language: 'en' });
  });

  it('returns an empty object when the deck has no headmatter', () => {
    expect(readHeadmatter('# Just a slide')).toEqual({});
  });
});

describe('listDecks', () => {
  it('reads every markdown deck, sorted, with its id and file', () => {
    const dir = deckDir({
      'b-talk.md': deck('title: B\nblogPostSlug: b-post\nlanguage: it\ntheme: default'),
      'a-talk.md': deck('title: A\ndescription: About A\nblogPostSlug: a-post\nlanguage: en'),
      'style.css': '.x {}',
    });

    expect(listDecks(dir)).toEqual([
      { id: 'a-talk', file: path.join(dir, 'a-talk.md'), title: 'A', description: 'About A', blogPostSlug: 'a-post', language: 'en' },
      { id: 'b-talk', file: path.join(dir, 'b-talk.md'), title: 'B', blogPostSlug: 'b-post', language: 'it' },
    ]);
  });

  it('rejects a deck that is not linked to a blog post', () => {
    const dir = deckDir({ 'orphan.md': deck('title: Orphan\nlanguage: en') });
    expect(() => listDecks(dir)).toThrow(/blogPostSlug/);
  });

  it('rejects an unsupported language', () => {
    const dir = deckDir({ 'de.md': deck('title: De\nblogPostSlug: de-post\nlanguage: de') });
    expect(() => listDecks(dir)).toThrow(/language/);
  });

  it('reads the real decks in the repository', () => {
    expect(listDecks().map(({ id, blogPostSlug, language }) => ({ id, blogPostSlug, language }))).toEqual([
      { id: '3-career-tips', blogPostSlug: '3-career-tips', language: 'en' },
      { id: 'about-this-site', blogPostSlug: 'about-this-site', language: 'en' },
    ]);
  });
});
