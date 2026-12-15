import type { Candidate, Pool } from './candidates.ts';
import type { Pick } from '../../src/utils/picks/schema.ts';
import type { BonusWin, TasteEntry } from './history.ts';
import { RUN_DIR } from './paths.ts';

const WRAP_WIDTH = 100;

export interface RunInfo {
  slug: string;
  issue: number;
  from: string;
  to: string;
  pubDate: string;
}

export interface FailedSource {
  source: string;
  error: string;
}

export interface SourceCount {
  source: string;
  pool: Pool;
  candidates: number;
}

export interface RunFile {
  name: string;
  content: string;
}

export function wrapText(text: string, width: number): string {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line !== '' && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line === '' ? word : `${line} ${word}`;
    }
  }
  if (line !== '') lines.push(line);
  return lines.join('\n');
}

const yesNo = (value: boolean) => (value ? 'yes' : 'no');

function sourceLine(candidate: Candidate): string {
  const parts = [`- Source: ${candidate.source}`, `pool: ${candidate.pool}`];
  if (candidate.via) parts.push(`via: ${candidate.via}`);
  if (candidate.alsoIn.length > 0) parts.push(`also in: ${candidate.alsoIn.join(', ')}`);
  return parts.join(' · ');
}

function factsLine(candidate: Candidate): string {
  const reading = candidate.readingMinutes === null ? 'unknown' : `${candidate.readingMinutes} min`;
  return [
    `- Published: ${candidate.publishedAt ?? 'unknown'}`,
    `Reading time: ${reading}`,
    `Text: ${candidate.previewOnly ? 'preview only' : 'full'}`,
    `Paywalled: ${yesNo(candidate.paywalled)}`,
  ].join(' · ');
}

export function renderCandidate(candidate: Candidate): string {
  const lines = [`## ${candidate.id} — ${candidate.title}`, '', `- URL: ${candidate.url}`, sourceLine(candidate), factsLine(candidate)];
  if (candidate.hackerNews) {
    lines.push(`- Hacker News: ${candidate.hackerNews.points} points, discussion ${candidate.hackerNews.discussionUrl}`);
  }
  lines.push(`- Summary: ${candidate.summary || '(none)'}`, '');
  lines.push(candidate.excerpt ? wrapText(candidate.excerpt, WRAP_WIDTH) : '(no text could be extracted)');
  return lines.join('\n');
}

export function candidateFiles(candidates: readonly Candidate[], perFile: number): RunFile[] {
  const files: RunFile[] = [];
  for (let start = 0; start < candidates.length; start += perFile) {
    const chunk = candidates.slice(start, start + perFile);
    files.push({
      name: `candidates-${String(files.length + 1).padStart(2, '0')}.md`,
      content: `${chunk.map(renderCandidate).join('\n\n---\n\n')}\n`,
    });
  }
  return files;
}

export interface IndexInput {
  run: RunInfo;
  candidateFileNames: readonly string[];
  sourceCounts: readonly SourceCount[];
  failedSources: readonly FailedSource[];
  bonusWins: readonly BonusWin[];
}

function bulletList<T>(items: readonly T[], render: (item: T) => string, empty: string): string[] {
  return items.length === 0 ? [empty] : items.map((item) => `- ${render(item)}`);
}

export function renderIndex({ run, candidateFileNames, sourceCounts, failedSources, bonusWins }: IndexInput): string {
  return [
    `# Weekly Picks run — issue #${run.issue} (\`${run.slug}\`)`,
    '',
    `Week covered: ${run.from} → ${run.to}. Publication date to write: ${run.pubDate}.`,
    '',
    '## Files to read, in this order',
    '',
    '- .claude/skills/weekly-picks/TASTE.md',
    `- ${RUN_DIR}/history.md`,
    ...candidateFileNames.map((name) => `- ${RUN_DIR}/${name}`),
    '',
    '## Candidates per source',
    '',
    ...bulletList(sourceCounts, (count) => `${count.source} (${count.pool}): ${count.candidates}`, 'No source returned anything.'),
    '',
    '## Unreachable sources',
    '',
    ...bulletList(failedSources, (failure) => `${failure.source}: ${failure.error}`, 'Every source answered.'),
    '',
    '## Bonus wins so far',
    '',
    ...bulletList(bonusWins, (win) => `${win.source}: ${win.wins}`, 'No bonus published yet.'),
    '',
  ].join('\n');
}

function details(pick: Pick, draftComment?: string): string {
  return [
    pick.why === undefined ? [] : [`  - why: ${pick.why}`],
    draftComment === undefined ? [] : [`  - draft comment: ${draftComment}`],
    pick.comment === undefined ? [] : [`  - his comment: ${pick.comment}`],
  ]
    .flat()
    .map((line) => `\n${line}`)
    .join('');
}

function renderEntry(entry: TasteEntry): string[] {
  return [
    `## ${entry.slug}`,
    '',
    '### Kept',
    ...bulletList(
      entry.kept,
      ({ pick, draftTier, finalTier, draftComment }) => `${pick.title} (${pick.source}) — ${draftTier} → ${finalTier}${details(pick, draftComment)}`,
      'Nothing.',
    ),
    '',
    '### Dropped',
    ...bulletList(entry.dropped, ({ pick, tier }) => `${pick.title} (${pick.source}) — was ${tier}${details({ ...pick, comment: undefined })}`, 'Nothing.'),
    '',
    '### Added by hand',
    ...bulletList(entry.added, ({ pick, tier }) => `${pick.title} (${pick.source}) — ${tier}${details(pick)}`, 'Nothing.'),
    '',
  ];
}

export function renderTasteHistory(entries: readonly TasteEntry[]): string {
  const header = ['# How Alessandro edited the last drafts', ''];
  if (entries.length === 0) return [...header, 'No published issue yet: rely on TASTE.md alone.', ''].join('\n');
  return [...header, ...entries.flatMap(renderEntry)].join('\n');
}
