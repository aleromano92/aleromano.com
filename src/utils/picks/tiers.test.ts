import { describe, it, expect } from 'vitest';
import { allPicks, picksByTier } from './tiers';

describe('picksByTier', () => {
  it('lists the non-empty tiers in reading order', () => {
    expect(picksByTier({ mustRead: ['a', 'b'], niceToRead: ['c'], bonus: 'd' })).toEqual([
      { tier: 'mustRead', picks: ['a', 'b'] },
      { tier: 'niceToRead', picks: ['c'] },
      { tier: 'bonus', picks: ['d'] },
    ]);
  });

  it('skips empty tiers and a missing bonus', () => {
    expect(picksByTier({ mustRead: [], niceToRead: ['c'] })).toEqual([{ tier: 'niceToRead', picks: ['c'] }]);
  });
});

describe('allPicks', () => {
  it('flattens every tier, bonus last', () => {
    expect(allPicks({ mustRead: ['a'], niceToRead: ['b', 'c'], bonus: 'd' })).toEqual(['a', 'b', 'c', 'd']);
    expect(allPicks({ mustRead: [], niceToRead: [] })).toEqual([]);
  });
});
