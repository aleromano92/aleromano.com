import { describe, expect, it } from 'vitest';
import { lostStrings } from '../../components/lost/strings';
import {
  DEVOURED_AT,
  WARNINGS_AT,
  captureProgress,
  captureTimes,
  coverGrowth,
  devoured,
  holeGrowth,
  nightfall,
  pullPose,
  streaksFor,
  tug,
  warningStage,
} from './pull';
import { outermost } from './swallow';

describe('the hole growing while you stay', () => {
  it('grows just enough to cover the farthest corner of the screen', () => {
    const corners = [{ x: -300, y: -400 }, { x: 100, y: 0 }];

    expect(coverGrowth(100, corners)).toBeCloseTo(5 * 1.15, 10);
    expect(coverGrowth(1000, corners)).toBe(1);
  });

  it('keeps its size for a while, then swells faster and faster until it covers everything', () => {
    expect(holeGrowth(0, 20)).toBe(1);
    expect(holeGrowth(6, 20)).toBe(1);
    expect(holeGrowth(40.5, 20)).toBeCloseTo(1 + 19 / 16, 10);
    expect(holeGrowth(DEVOURED_AT, 20)).toBe(20);
    expect(holeGrowth(500, 20)).toBe(20);
  });

  it('draws fewer streaks of light as the hole grows past the screen, never below a floor', () => {
    expect(streaksFor(300, 1, 90)).toBe(300);
    expect(streaksFor(300, 2, 90)).toBe(150);
    expect(streaksFor(300, 10, 90)).toBe(90);
    expect(streaksFor(60, 10, 90)).toBe(60);
  });

  it('lets the dark close in over the last twenty seconds', () => {
    expect(nightfall(50)).toBe(0);
    expect(nightfall(63)).toBeCloseTo(0.25, 10);
    expect(nightfall(DEVOURED_AT - 1)).toBe(1);
  });

  it('has devoured the page after seventy-five seconds', () => {
    expect(DEVOURED_AT).toBe(75);
    expect(devoured(74.9)).toBe(false);
    expect(devoured(75)).toBe(true);
  });
});

describe('the warnings', () => {
  it('say nothing at first, then get more urgent', () => {
    expect(warningStage(0)).toBe(-1);
    expect(warningStage(WARNINGS_AT[0])).toBe(0);
    expect(warningStage(WARNINGS_AT[1] - 0.1)).toBe(0);
    expect(warningStage(WARNINGS_AT[3])).toBe(3);
    expect(warningStage(DEVOURED_AT)).toBe(3);
  });

  it('come before the end, one message for each, in both languages', () => {
    expect(WARNINGS_AT.every((at) => at < DEVOURED_AT)).toBe(true);
    expect(lostStrings('en').warnings).toHaveLength(WARNINGS_AT.length);
    expect(lostStrings('it').warnings).toHaveLength(WARNINGS_AT.length);
  });
});

describe('when each element is pulled in', () => {
  it('takes the nearest first and keeps the way home for last', () => {
    const times = captureTimes([500, 100, 300, 200], [false, false, false, true]);

    expect(times[1]).toBeLessThan(times[2]);
    expect(times[2]).toBeLessThan(times[0]);
    expect(times[3]).toBeGreaterThan(times[0]);
  });

  it('is gone before the time is up', () => {
    const times = captureTimes([10, 20, 30, 40], [false, false, false, true]);

    expect(times.every((at) => captureProgress(DEVOURED_AT, at) === 1)).toBe(true);
    expect(times.every((at) => captureProgress(at, at) === 0)).toBe(true);
  });

  it('copes with a single element', () => {
    expect(captureTimes([50], [false])).toHaveLength(1);
  });

  it('feels the tug growing before it lets go', () => {
    expect(tug(0, 60)).toBe(0);
    expect(tug(52.5, 60)).toBeCloseTo(0.25, 10);
    expect(tug(60, 60)).toBe(1);
  });
});

describe('an element being pulled', () => {
  const offset = { x: 300, y: 0 };

  it('stays put while the pull has not reached it', () => {
    const pose = pullPose(offset, 0, 100, 0);

    expect(pose).toEqual({ x: 300, y: 0, rotate: 0, stretch: 1, squash: 1, opacity: 1 });
  });

  it('spirals into the centre, stretched and then crushed', () => {
    const halfway = pullPose(offset, 53, 50, 0);
    const end = pullPose(offset, 56, 50, 0);

    expect(Math.hypot(halfway.x, halfway.y)).toBeLessThan(300 * 0.9 * 0.5);
    expect(halfway.stretch).toBeGreaterThan(1);
    expect(halfway.squash).toBeLessThan(1);
    expect(end.x).toBeCloseTo(0, 10);
    expect(end.y).toBeCloseTo(0, 10);
    expect(end.opacity).toBe(0);
    expect(end.squash).toBe(0);
  });
});

describe('choosing what to pull', () => {
  it('moves a parent rather than its children twice', () => {
    const node = (name: string, children: string[] = []) => ({
      name,
      contains: (other: { name: string }) => other.name === name || children.includes(other.name),
    });
    const paragraph = node('p', ['link']);
    const link = node('link');
    const button = node('button');

    expect(outermost([paragraph, link, button])).toEqual([paragraph, button]);
  });
});
