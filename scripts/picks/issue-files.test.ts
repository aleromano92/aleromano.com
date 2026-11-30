import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseIssueYaml, readIssueDir } from './issue-files.ts';

const validYaml = `issue: 2
from: 2026-11-24
to: 2026-11-30
pubDate: 2026-12-01
mustRead:
  - title: Calm incident reviews
    url: https://leaddev.com/calm
    source: LeadDev
    comment: >
      Blameless, but not toothless.
`;

describe('parseIssueYaml', () => {
  it('parses and validates an issue file', () => {
    const issue = parseIssueYaml(validYaml);
    expect(issue.issue).toBe(2);
    expect(issue.to).toEqual(new Date('2026-11-30'));
    expect(issue.mustRead[0].comment).toBe('Blameless, but not toothless.');
  });

  it('throws on a schema violation', () => {
    expect(() => parseIssueYaml(validYaml.replace('issue: 2', 'issue: -1'))).toThrow();
  });
});

describe('readIssueDir', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'picks-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('maps each YAML file to its slug and ignores other files', async () => {
    await writeFile(path.join(dir, '2026-w49.yaml'), validYaml);
    await writeFile(path.join(dir, '.gitkeep'), '');
    await writeFile(path.join(dir, 'notes.md'), '# not an issue');
    const issues = await readIssueDir(dir);
    expect([...issues.keys()]).toEqual(['2026-w49']);
    expect(issues.get('2026-w49')?.issue).toBe(2);
  });

  it('names the file that fails validation', async () => {
    await writeFile(path.join(dir, '2026-w50.yaml'), 'issue: nope');
    await expect(readIssueDir(dir)).rejects.toThrow('2026-w50.yaml');
  });

  it('treats a missing directory as having no issues', async () => {
    expect((await readIssueDir(path.join(dir, 'missing'))).size).toBe(0);
  });
});
