import { describe, expect, it } from 'vitest';
import { nowCards, nowContent } from './now';

const TITLES = { learning: 'Learning', reading: 'Reading', sideProjects: 'Side projects', personal: 'Personal' };

describe('NOW cards', () => {
  it('keep the fixed order of the categories and skip the empty ones', () => {
    const cards = nowCards({ personal: ['Run'], learning: [], reading: ['A book'], sideProjects: [] }, TITLES);

    expect(cards.map((card) => card.title)).toEqual(['Reading', 'Personal']);
  });

  it('turn a current entry into plain text without a status', () => {
    const [card] = nowCards({ learning: ['A course'], reading: [], sideProjects: [], personal: [] }, TITLES);

    expect(card.entries).toEqual([{ text: 'A course' }]);
  });

  it('carry the status and the comment of a past entry', () => {
    const entry = { text: 'A course', status: 'dropped' as const, comment: 'Too long' };
    const [card] = nowCards({ learning: [entry], reading: [], sideProjects: [], personal: [] }, TITLES);

    expect(card.entries).toEqual([entry]);
  });
});

describe('NOW content', () => {
  it('has the same quarters, in the same order, in both languages', () => {
    const quarters = (language: 'en' | 'it') => nowContent(language).history.map((quarter) => quarter.quarter);

    expect(quarters('it')).toEqual(quarters('en'));
    expect(quarters('en').length).toBeGreaterThan(0);
  });

  it('archives every past entry with the same status in both languages', () => {
    const statuses = (language: 'en' | 'it') =>
      nowContent(language).history.map((quarter) =>
        nowCards(quarter, TITLES).map((card) => card.entries.map((entry) => entry.status)),
      );

    expect(statuses('it')).toEqual(statuses('en'));
  });
});
