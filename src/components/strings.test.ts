import { describe, expect, it } from 'vitest';
import type { SupportedLanguage } from '../types/i18n';
import { aboutStrings } from './about/strings';
import { noticeStrings } from './chrome/notice-strings';
import { chromeStrings } from './chrome/strings';
import { contactStrings } from './contact/strings';
import { cvStrings } from './cv/strings';
import { homeStrings } from './home/strings';
import { lostStrings } from './lost/strings';
import { blogStrings, postStrings } from './posts/strings';

const SETS: Record<string, (language: SupportedLanguage) => object> = {
  aboutStrings,
  blogStrings,
  chromeStrings,
  contactStrings,
  cvStrings,
  homeStrings,
  lostStrings,
  noticeStrings,
  postStrings,
};

function said(value: unknown): unknown {
  if (typeof value === 'function') return said(value(2));
  return value;
}

function shape(value: unknown): unknown {
  const actual = said(value);
  if (Array.isArray(actual)) return actual.map(shape);
  if (actual !== null && typeof actual === 'object') {
    return Object.fromEntries(Object.entries(actual).map(([key, inner]) => [key, shape(inner)]));
  }
  return typeof actual;
}

function texts(value: unknown, path = ''): [string, string][] {
  const actual = said(value);
  if (typeof actual === 'string') return [[path, actual]];
  if (actual === null || typeof actual !== 'object') return [];
  return Object.entries(actual).flatMap(([key, inner]) => texts(inner, `${path}.${key}`));
}

describe.each(Object.entries(SETS))('%s', (_name, strings) => {
  it('says the same things, in the same structure, in English and in Italian', () => {
    expect(shape(strings('it'))).toEqual(shape(strings('en')));
  });

  it('leaves no text empty in either language', () => {
    for (const language of ['en', 'it'] as const) {
      const empty = texts(strings(language)).filter(([, text]) => text.trim() === '');
      expect(empty).toEqual([]);
    }
  });
});

describe('texts with a number in them', () => {
  it('count posts and topics in both languages', () => {
    expect(blogStrings('en').postCount(1)).toContain('1');
    expect(blogStrings('it').postCount(3)).toContain('3');
    expect(blogStrings('en').allTopics(12)).toContain('12');
    expect(blogStrings('it').allPosts(40)).toContain('40');
  });

  it('name the topic they are about', () => {
    expect(blogStrings('en').postsAbout('Testing')).toContain('Testing');
    expect(blogStrings('it').postsAboutDescription('Testing')).toContain('Testing');
  });
});
