import { describe, it, expect } from 'vitest';
import { readdir } from 'node:fs/promises';
import { readIssueDir } from './issue-files.ts';
import { DRAFTS_DIR, PUBLISHED_DIR } from './paths.ts';

describe('published Weekly Picks issues', () => {
  it('every file is a valid issue named after its ISO week', async () => {
    const files = (await readdir(PUBLISHED_DIR)).filter((name) => !name.startsWith('.'));
    expect(files.filter((name) => !/^\d{4}-w\d{2}\.yaml$/.test(name))).toEqual([]);
    await expect(readIssueDir(PUBLISHED_DIR)).resolves.toBeInstanceOf(Map);
  });

  it('issue numbers are unique', async () => {
    const numbers = [...(await readIssueDir(PUBLISHED_DIR)).values()].map((issue) => issue.issue);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it('every draft kept for taste learning is still a valid issue', async () => {
    await expect(readIssueDir(DRAFTS_DIR)).resolves.toBeInstanceOf(Map);
  });
});
