import type { Issue, Pick } from '../../src/utils/picks/schema.ts';
import { allPicks, picksByTier } from '../../src/utils/picks/tiers.ts';
import type { Tier } from '../../src/utils/picks/tiers.ts';
import { canonicalizeUrl } from './canonical-url.ts';

export const TASTE_HISTORY_LIMIT = 8;

export interface KeptPick {
  pick: Pick;
  draftTier: Tier;
  finalTier: Tier;
  draftComment?: string;
}

export interface PlacedPick {
  pick: Pick;
  tier: Tier;
}

export interface TasteEntry {
  slug: string;
  kept: KeptPick[];
  dropped: PlacedPick[];
  added: PlacedPick[];
}

export interface BonusWin {
  source: string;
  wins: number;
}

const keyOf = (pick: Pick) => canonicalizeUrl(pick.url) ?? pick.url;

function placements(issue: Issue): Map<string, PlacedPick> {
  const placed = new Map<string, PlacedPick>();
  for (const { tier, picks } of picksByTier(issue)) {
    for (const pick of picks) placed.set(keyOf(pick), { pick, tier });
  }
  return placed;
}

function compareDraft(slug: string, draft: Issue, final: Issue): TasteEntry {
  const drafted = placements(draft);
  const reviewed = placements(final);
  const entry: TasteEntry = { slug, kept: [], dropped: [], added: [] };
  for (const [key, before] of drafted) {
    const after = reviewed.get(key);
    if (after === undefined) entry.dropped.push(before);
    else if (!after.pick.keep) entry.dropped.push(after);
    else entry.kept.push({ pick: after.pick, draftTier: before.tier, finalTier: after.tier, draftComment: before.pick.comment });
  }
  for (const [key, after] of reviewed) {
    if (!drafted.has(key) && after.pick.keep) entry.added.push(after);
  }
  return entry;
}

export function buildTasteHistory(
  drafts: ReadonlyMap<string, Issue>,
  published: ReadonlyMap<string, Issue>,
  limit = TASTE_HISTORY_LIMIT,
): TasteEntry[] {
  return [...drafts.keys()]
    .filter((slug) => published.has(slug))
    .sort((a, b) => b.localeCompare(a))
    .slice(0, limit)
    .map((slug) => compareDraft(slug, drafts.get(slug) as Issue, published.get(slug) as Issue));
}

export function bonusWins(published: Iterable<Issue>): BonusWin[] {
  const counts = new Map<string, number>();
  for (const issue of published) {
    if (issue.bonus?.keep) counts.set(issue.bonus.source, (counts.get(issue.bonus.source) ?? 0) + 1);
  }
  return [...counts]
    .map(([source, wins]) => ({ source, wins }))
    .sort((a, b) => b.wins - a.wins || a.source.localeCompare(b.source));
}

export function nextIssueNumber(published: Iterable<Issue>): number {
  return Math.max(0, ...[...published].map((issue) => issue.issue)) + 1;
}

export function publishedUrls(published: Iterable<Issue>): Set<string> {
  return new Set([...published].flatMap((issue) => allPicks(issue).map(keyOf)));
}
