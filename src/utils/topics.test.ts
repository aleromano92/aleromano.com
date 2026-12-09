import { describe, expect, it } from 'vitest';
import { alphabeticalTopics, countTopics, mostUsedTopics, topicUrl, topicsIndexUrl } from './topics';

const post = (...tags: string[]) => ({ data: { tags } });
const posts = [post('AI', 'DevOps'), post('AI', 'career'), post('AI', 'Best Practices'), post('DevOps')];

describe('countTopics', () => {
  it('counts how many posts carry each topic', () => {
    expect(countTopics(posts)).toEqual([
      { topic: 'AI', count: 3 },
      { topic: 'DevOps', count: 2 },
      { topic: 'career', count: 1 },
      { topic: 'Best Practices', count: 1 },
    ]);
  });

  it('gives nothing for no posts', () => {
    expect(countTopics([])).toEqual([]);
  });
});

describe('alphabeticalTopics', () => {
  it('ignores letter case', () => {
    expect(alphabeticalTopics(countTopics(posts)).map((entry) => entry.topic)).toEqual([
      'AI',
      'Best Practices',
      'career',
      'DevOps',
    ]);
  });
});

describe('mostUsedTopics', () => {
  const topics = countTopics(posts);

  it('ranks by count, then by name', () => {
    expect(mostUsedTopics(topics, 3).map((entry) => entry.topic)).toEqual(['AI', 'DevOps', 'Best Practices']);
  });

  it('adds the selected topic when it is not among the most used', () => {
    expect(mostUsedTopics(topics, 2, 'career').map((entry) => entry.topic)).toEqual(['AI', 'DevOps', 'career']);
  });

  it('does not repeat a selected topic that is already listed', () => {
    expect(mostUsedTopics(topics, 2, 'AI').map((entry) => entry.topic)).toEqual(['AI', 'DevOps']);
  });

  it('ignores a selected topic no post carries', () => {
    expect(mostUsedTopics(topics, 2, 'Nope').map((entry) => entry.topic)).toEqual(['AI', 'DevOps']);
  });
});

describe('topic URLs', () => {
  it('keeps English at the root and prefixes Italian', () => {
    expect(topicUrl('AI', 'en')).toBe('/posts/tags/AI');
    expect(topicUrl('AI', 'it')).toBe('/it/posts/tags/AI');
    expect(topicsIndexUrl('en')).toBe('/posts/tags');
    expect(topicsIndexUrl('it')).toBe('/it/posts/tags');
  });

  it('encodes a topic with spaces', () => {
    expect(topicUrl('Best Practices', 'en')).toBe('/posts/tags/Best%20Practices');
  });
});
