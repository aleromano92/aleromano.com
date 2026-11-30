import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';
import { issueSchema } from '../../src/utils/picks/schema.ts';
import type { Issue } from '../../src/utils/picks/schema.ts';

export function parseIssueYaml(source: string): Issue {
  return issueSchema.parse(parse(source));
}

async function yamlFilesIn(dir: string): Promise<string[]> {
  try {
    return (await readdir(dir)).filter((name) => name.endsWith('.yaml')).sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

export async function readIssueDir(dir: string): Promise<Map<string, Issue>> {
  const issues = new Map<string, Issue>();
  for (const name of await yamlFilesIn(dir)) {
    try {
      issues.set(path.basename(name, '.yaml'), parseIssueYaml(await readFile(path.join(dir, name), 'utf8')));
    } catch (error) {
      throw new Error(`${name}: ${(error as Error).message}`);
    }
  }
  return issues;
}
