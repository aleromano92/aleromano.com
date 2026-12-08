import { parse } from 'yaml';
import { commentLinks } from '../../src/utils/picks/comment-links.ts';
import { issueSchema } from '../../src/utils/picks/schema.ts';
import type { Issue, Pick } from '../../src/utils/picks/schema.ts';
import { picksByTier } from '../../src/utils/picks/tiers.ts';
import type { Tier } from '../../src/utils/picks/tiers.ts';
import { canonicalizeUrl } from './canonical-url.ts';
import type { Candidate } from './candidates.ts';
import type { RunInfo } from './run-files.ts';
import { toIsoDate } from './week.ts';

export interface DraftCheckInput {
  yamlText: string;
  prBody: string;
  run: RunInfo;
  candidates: readonly Candidate[];
}

export interface DraftCheckResult {
  issue: Issue | null;
  errors: string[];
}

const SECRET_PATTERNS = [/sk-ant-[A-Za-z0-9_-]{8,}/, /\bgh[pousr]_[A-Za-z0-9]{20,}/, /\bgithub_pat_[A-Za-z0-9_]{20,}/];
const URL_PATTERN = /https?:\/\/[^\s<>()[\]"'`]+/g;

export function parseDraft(yamlText: string): DraftCheckResult {
  let data: unknown;
  try {
    data = parse(yamlText);
  } catch (error) {
    return { issue: null, errors: [`YAML: ${(error as Error).message.split('\n')[0]}`] };
  }
  const parsed = issueSchema.safeParse(data);
  if (parsed.success) return { issue: parsed.data, errors: [] };
  return { issue: null, errors: parsed.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`) };
}

function runMismatches(issue: Issue, run: RunInfo): string[] {
  const expected: Array<[string, string, string]> = [
    ['issue', String(run.issue), String(issue.issue)],
    ['from', run.from, toIsoDate(issue.from)],
    ['to', run.to, toIsoDate(issue.to)],
    ['pubDate', run.pubDate, toIsoDate(issue.pubDate)],
  ];
  return expected
    .filter(([, want, found]) => want !== found)
    .map(([field, want, found]) => `${field} must be ${want}, found ${found}`);
}

function poolError(tier: Tier, url: string, candidate: Candidate): string | null {
  if (tier === 'bonus' && candidate.pool !== 'bonus') {
    return `bonus: ${url} comes from a subscription, the bonus must come from outside them`;
  }
  if (tier !== 'bonus' && candidate.pool === 'bonus') {
    return `${tier}: ${url} comes from the bonus pool, only the bonus may use it`;
  }
  return null;
}

function pickError(tier: Tier, url: string, byUrl: ReadonlyMap<string, Candidate>): string | null {
  const canonical = canonicalizeUrl(url) ?? url;
  const candidate = byUrl.get(canonical);
  if (candidate === undefined) return `${tier}: ${url} is not one of this week’s candidates`;
  if (canonical !== url) return `${tier}: use the candidate URL exactly, ${canonical}`;
  return poolError(tier, url, candidate);
}

function linkErrors(issue: Issue, byUrl: ReadonlyMap<string, Candidate>): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const { tier, picks } of picksByTier(issue)) {
    for (const { url } of picks) {
      const error = seen.has(url) ? `${tier}: ${url} is picked more than once` : pickError(tier, url, byUrl);
      if (error !== null) errors.push(error);
      seen.add(url);
    }
  }
  return errors;
}

export function placedPicks(issue: Issue): Array<{ pick: Pick; where: string }> {
  return picksByTier(issue).flatMap(({ tier, picks }) =>
    picks.map((pick, index) => ({ pick, where: tier === 'bonus' ? tier : `${tier}.${index}` })),
  );
}

export function missingItalianComments(issue: Issue): string[] {
  return placedPicks(issue)
    .filter(({ pick }) => pick.commentIt === undefined)
    .map(({ where }) => `${where}: add commentIt, the Italian translation of comment`);
}

const INSTRUCTION = /\bCLAUDE\s+[A-Z]/;

export function bothComments(pick: Pick): string {
  return `${pick.comment} ${pick.commentIt ?? ''}`;
}

export function picksWithInstructions(issue: Issue): string[] {
  return placedPicks(issue)
    .filter(({ pick }) => INSTRUCTION.test(bothComments(pick)))
    .map(({ where }) => where);
}

function draftedCommentErrors(issue: Issue): string[] {
  const links = placedPicks(issue)
    .filter(({ pick }) => commentLinks(bothComments(pick)).length > 0)
    .map(({ where }) => `${where}: leave links out of the comments, Alessandro adds his own in review`);
  const instructions = picksWithInstructions(issue).map((where) => `${where}: CLAUDE instructions are Alessandro's, leave them out`);
  return [...links, ...instructions];
}

function prBodyErrors(prBody: string, candidates: readonly Candidate[]): string[] {
  if (prBody.trim() === '') return ['the PR body is empty'];
  const allowed = new Set(candidates.flatMap((candidate) => [candidate.url, candidate.hackerNews?.discussionUrl ?? '']));
  return [...prBody.matchAll(URL_PATTERN)]
    .map((match) => match[0].replace(/[.,;:!?]+$/, ''))
    .filter((url) => !allowed.has(canonicalizeUrl(url) ?? url))
    .map((url) => `PR body links to ${url}, which is not a candidate`);
}

function secretErrors(texts: Record<string, string>): string[] {
  return Object.entries(texts)
    .filter(([, text]) => SECRET_PATTERNS.some((pattern) => pattern.test(text)))
    .map(([label]) => `the ${label} contains something that looks like a secret`);
}

export function checkDraft({ yamlText, prBody, run, candidates }: DraftCheckInput): DraftCheckResult {
  const secrets = secretErrors({ 'issue file': yamlText, 'PR body': prBody });
  const { issue, errors } = parseDraft(yamlText);
  if (issue === null) return { issue, errors: [...errors, ...secrets] };

  const byUrl = new Map(candidates.map((candidate) => [candidate.url, candidate]));
  return {
    issue,
    errors: [
      ...runMismatches(issue, run),
      ...linkErrors(issue, byUrl),
      ...missingItalianComments(issue),
      ...draftedCommentErrors(issue),
      ...prBodyErrors(prBody, candidates),
      ...secrets,
    ],
  };
}
