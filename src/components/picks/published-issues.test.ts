import { readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { hasPublishedIssues } from './published-issues';

describe('hasPublishedIssues', () => {
  it('is false when no issue file exists', () => {
    expect(hasPublishedIssues({})).toBe(false);
  });

  it('is true once an issue file exists', () => {
    expect(hasPublishedIssues({ '/src/content/picks/2026-w49.yaml': () => Promise.resolve('') })).toBe(true);
  });

  it('defaults to the issue files in src/content/picks', () => {
    const onDisk = readdirSync('src/content/picks').some((file) => file.endsWith('.yaml'));
    expect(hasPublishedIssues()).toBe(onDisk);
  });
});
