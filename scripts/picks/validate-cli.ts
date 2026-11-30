import { writeFileSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { VALIDATION_ERRORS_PATH, validationErrorsReport } from './agent.ts';
import type { Candidate } from './candidates.ts';
import { checkDraft } from './draft-check.ts';
import { DRAFTS_DIR, PUBLISHED_DIR, RUN_DIR } from './paths.ts';
import { finalPrBody, prTitle } from './pr-body.ts';
import type { FailedSource, RunInfo } from './run-files.ts';

interface CandidatesFile {
  candidates: Candidate[];
  failedSources: FailedSource[];
}

async function readOptional(file: string): Promise<string | null> {
  try {
    return await readFile(file, 'utf8');
  } catch {
    return null;
  }
}

function fail(errors: readonly string[]): never {
  writeFileSync(VALIDATION_ERRORS_PATH, validationErrorsReport(issuePath, errors));
  for (const error of errors) console.error(`::error title=Weekly picks draft::${error}`);
  process.exit(1);
}

const run = JSON.parse(await readFile(path.join(RUN_DIR, 'run.json'), 'utf8')) as RunInfo;
const { candidates, failedSources } = JSON.parse(await readFile(path.join(RUN_DIR, 'candidates.json'), 'utf8')) as CandidatesFile;
const issuePath = path.join(PUBLISHED_DIR, `${run.slug}.yaml`);
const yamlText = await readOptional(issuePath);
const digest = (await readOptional(path.join(RUN_DIR, 'pr-body.md'))) ?? '';

if (yamlText === null) fail([`Claude did not write ${issuePath}`]);

const { errors } = checkDraft({ yamlText, prBody: digest, run, candidates });
if (errors.length > 0) fail(errors);

await mkdir(DRAFTS_DIR, { recursive: true });
await copyFile(issuePath, path.join(DRAFTS_DIR, `${run.slug}.yaml`));
await writeFile(path.join(RUN_DIR, 'pr-body.final.md'), finalPrBody({ digest, run, failedSources, candidateCount: candidates.length }));
await writeFile(path.join(RUN_DIR, 'pr-title.txt'), prTitle(run));
console.log(`Draft for issue #${run.issue} (${run.slug}) is valid.`);
