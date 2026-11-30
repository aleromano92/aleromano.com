import { appendFile, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { collect } from './collect.ts';
import type { CollectResult } from './collect.ts';
import { httpFetchText } from './http.ts';
import { readIssueDir } from './issue-files.ts';
import { DRAFTS_DIR, PUBLISHED_DIR, RUN_DIR } from './paths.ts';
import { candidateFiles, renderIndex, renderTasteHistory } from './run-files.ts';
import { SOURCES } from './sources.ts';

const CANDIDATES_PER_FILE = 10;

async function setOutputs(values: Record<string, string>): Promise<void> {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (!outputFile) return;
  await appendFile(outputFile, Object.entries(values).map(([key, value]) => `${key}=${value}\n`).join(''));
}

async function writeRunFiles(result: CollectResult): Promise<void> {
  await rm(RUN_DIR, { recursive: true, force: true });
  await mkdir(RUN_DIR, { recursive: true });
  const files = candidateFiles(result.candidates, CANDIDATES_PER_FILE);
  const index = renderIndex({
    run: result.run,
    candidateFileNames: files.map((file) => file.name),
    sourceCounts: result.sourceCounts,
    failedSources: result.failedSources,
    bonusWins: result.bonusWins,
  });
  const all = [
    { name: 'run.json', content: `${JSON.stringify(result.run, null, 2)}\n` },
    { name: 'candidates.json', content: `${JSON.stringify({ candidates: result.candidates, failedSources: result.failedSources }, null, 2)}\n` },
    { name: 'index.md', content: index },
    { name: 'history.md', content: renderTasteHistory(result.history) },
    ...files,
  ];
  await Promise.all(all.map((file) => writeFile(path.join(RUN_DIR, file.name), file.content)));
}

const result = await collect({
  now: new Date(),
  sources: SOURCES,
  fetchText: httpFetchText,
  published: await readIssueDir(PUBLISHED_DIR),
  drafts: await readIssueDir(DRAFTS_DIR),
});

if (result.alreadyPublished) {
  console.log(`Issue ${result.run.slug} is already published: nothing to do.`);
  await setOutputs({ skip: 'true', slug: result.run.slug });
} else {
  for (const failure of result.failedSources) {
    console.log(`::warning title=Weekly picks::${failure.source} unreachable: ${failure.error}`);
  }
  if (result.candidates.length === 0) {
    console.error('::error title=Weekly picks::No candidates collected from any source.');
    process.exit(1);
  }
  await writeRunFiles(result);
  console.log(`Collected ${result.candidates.length} candidates for issue #${result.run.issue} (${result.run.slug}).`);
  await setOutputs({ skip: 'false', slug: result.run.slug, issue: String(result.run.issue) });
}
