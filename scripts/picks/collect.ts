import type { Issue } from '../../src/utils/picks/schema.ts';
import { assignIds, excludeUrls, mergeDuplicates, toCandidate } from './candidates.ts';
import type { Candidate } from './candidates.ts';
import { enrichItems } from './enrich.ts';
import { bonusWins, buildTasteHistory, nextIssueNumber, publishedUrls } from './history.ts';
import type { BonusWin, TasteEntry } from './history.ts';
import type { FailedSource, RunInfo, SourceCount } from './run-files.ts';
import { itemsFromSource } from './source-items.ts';
import type { FetchText } from './source-items.ts';
import type { Source } from './sources.ts';
import { issueWeekFor, toIsoDate } from './week.ts';
import type { IssueWeek } from './week.ts';

export interface CollectInput {
  now: Date;
  sources: readonly Source[];
  fetchText: FetchText;
  published: ReadonlyMap<string, Issue>;
  drafts: ReadonlyMap<string, Issue>;
}

export interface CollectResult {
  run: RunInfo;
  alreadyPublished: boolean;
  candidates: Candidate[];
  failedSources: FailedSource[];
  sourceCounts: SourceCount[];
  history: TasteEntry[];
  bonusWins: BonusWin[];
}

interface SourceOutcome {
  source: Source;
  candidates: Candidate[];
  error?: string;
}

async function collectSource(source: Source, week: IssueWeek, fetchText: FetchText): Promise<SourceOutcome> {
  try {
    const items = await enrichItems(await itemsFromSource(source, week, fetchText), week, fetchText);
    return { source, candidates: items.map((item) => toCandidate(item, source)) };
  } catch (error) {
    return { source, candidates: [], error: (error as Error).message };
  }
}

function countBySource(outcomes: readonly SourceOutcome[]): SourceCount[] {
  const counts = new Map<string, SourceCount>();
  for (const { source, candidates, error } of outcomes) {
    if (error !== undefined) continue;
    const count = counts.get(source.name) ?? { source: source.name, pool: source.pool, candidates: 0 };
    counts.set(source.name, { ...count, candidates: count.candidates + candidates.length });
  }
  return [...counts.values()];
}

export async function collect({ now, sources, fetchText, published, drafts }: CollectInput): Promise<CollectResult> {
  const week = issueWeekFor(now);
  const run: RunInfo = {
    slug: week.slug,
    issue: nextIssueNumber(published.values()),
    from: toIsoDate(week.from),
    to: toIsoDate(week.to),
    pubDate: toIsoDate(now),
  };
  const shared = { run, history: buildTasteHistory(drafts, published), bonusWins: bonusWins(published.values()) };
  if (published.has(week.slug)) {
    return { ...shared, alreadyPublished: true, candidates: [], failedSources: [], sourceCounts: [] };
  }

  const outcomes = await Promise.all(sources.map((source) => collectSource(source, week, fetchText)));
  const merged = mergeDuplicates(outcomes.flatMap((outcome) => outcome.candidates));
  return {
    ...shared,
    alreadyPublished: false,
    candidates: assignIds(excludeUrls(merged, publishedUrls(published.values()))),
    failedSources: outcomes
      .filter((outcome) => outcome.error !== undefined)
      .map((outcome) => ({ source: outcome.source.name, error: outcome.error as string })),
    sourceCounts: countBySource(outcomes),
  };
}
