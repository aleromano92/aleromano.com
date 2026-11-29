import { describe, it, expect } from 'vitest';
import { previewBanner } from './preview';

describe('previewBanner', () => {
  it('is absent outside a preview build', () => {
    expect(previewBanner(undefined, undefined)).toBeNull();
    expect(previewBanner('', 'abcdef0123456789')).toBeNull();
  });

  it('is absent when the PR number is not purely digits', () => {
    expect(previewBanner('12a', undefined)).toBeNull();
    expect(previewBanner('a12', undefined)).toBeNull();
    expect(previewBanner('1 2', undefined)).toBeNull();
    expect(previewBanner('<b>', undefined)).toBeNull();
  });

  it('names the PR and its short commit, linking to the PR', () => {
    expect(previewBanner('205', 'abcdef0123456789')).toEqual({
      text: 'Preview · PR #205 · abcdef0',
      href: 'https://github.com/aleromano92/aleromano.com/pull/205',
    });
  });

  it('names only the PR when the commit is unknown', () => {
    expect(previewBanner('7', undefined)).toEqual({
      text: 'Preview · PR #7',
      href: 'https://github.com/aleromano92/aleromano.com/pull/7',
    });
    expect(previewBanner('7', '')?.text).toBe('Preview · PR #7');
  });
});
