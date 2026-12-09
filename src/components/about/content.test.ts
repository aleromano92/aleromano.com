import { describe, expect, it } from 'vitest';
import { biographyChapters } from './biography';
import { relevantJobs } from './experience';
import { aboutStrings } from './strings';

describe('About content in both languages', () => {
  it('tells the biography in the same chapters with the same photos', () => {
    const photos = (language: 'en' | 'it') =>
      biographyChapters(language).map((chapter) => chapter.photos.map((photo) => photo.image));

    expect(photos('it')).toEqual(photos('en'));
    expect(photos('en').every((trio) => trio.length === 3)).toBe(true);
  });

  it('gives every photo a caption and a description', () => {
    for (const language of ['en', 'it'] as const) {
      for (const photo of biographyChapters(language).flatMap((chapter) => chapter.photos)) {
        expect(photo.caption).not.toBe('');
        expect(photo.alt).not.toBe('');
      }
    }
  });

  it('lists the same roles in the same order, with one current role', () => {
    const companies = (language: 'en' | 'it') => relevantJobs(language).map((job) => job.company);

    expect(companies('it')).toEqual(companies('en'));
    expect(relevantJobs('en').filter((job) => job.current)).toHaveLength(1);
    expect(relevantJobs('it').filter((job) => job.current)).toHaveLength(1);
  });

  it('has every interface text in both languages', () => {
    const english = aboutStrings('en');
    const italian = aboutStrings('it');

    expect(Object.keys(italian)).toEqual(Object.keys(english));
    expect(italian.title).not.toBe(english.title);
    expect(italian.xPosts.map((post) => post.href)).toEqual(english.xPosts.map((post) => `/it${post.href}`));
  });
});
