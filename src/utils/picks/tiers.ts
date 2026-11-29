export const TIERS = ['mustRead', 'niceToRead', 'bonus'] as const;

export type Tier = (typeof TIERS)[number];

export interface TieredPicks<P> {
  mustRead: P[];
  niceToRead: P[];
  bonus?: P;
}

export interface TierGroup<P> {
  tier: Tier;
  picks: P[];
}

export function picksByTier<P>(issue: TieredPicks<P>): TierGroup<P>[] {
  const groups: TierGroup<P>[] = [
    { tier: 'mustRead', picks: issue.mustRead },
    { tier: 'niceToRead', picks: issue.niceToRead },
    { tier: 'bonus', picks: issue.bonus === undefined ? [] : [issue.bonus] },
  ];
  return groups.filter((group) => group.picks.length > 0);
}

export function allPicks<P>(issue: TieredPicks<P>): P[] {
  return picksByTier(issue).flatMap((group) => group.picks);
}
