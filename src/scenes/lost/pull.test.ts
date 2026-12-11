import { describe, expect, it } from 'vitest';
import { lostStrings } from '../../components/lost/strings';
import {
  DEVOURED_AT,
  WARNINGS_AT,
  captureTimes,
  coverGrowth,
  devoured,
  holeGrowth,
  nightfall,
  tide,
  tug,
  tugPose,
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

  it('is taken before the time is up, leaving the last piece time to fall', () => {
    const times = captureTimes([10, 20, 30, 40], [false, false, false, true]);

    expect(times.every((at) => at >= 20 && at <= DEVOURED_AT - 9)).toBe(true);
    expect(times[3]).toBe(66);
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

describe('an element feeling the tide', () => {
  const offset = { x: 300, y: 0 };

  it('stays put while the pull has not reached it', () => {
    expect(tugPose(offset, 0, 100, 0)).toEqual({ x: 300, y: 0, angle: 0, stretch: 1, squash: 1 });
  });

  it('leans towards the hole, trembling, just before it is torn off', () => {
    const still = tugPose(offset, 50, 50, Math.PI / 2);
    const later = tugPose(offset, 50, 50, 0);

    expect(still.x).toBeCloseTo(300 * 0.9 + 3 * Math.sin(50 * 23 + Math.PI / 2), 10);
    expect(Math.abs(still.x - 270)).toBeLessThanOrEqual(3);
    expect(Math.abs(later.y)).toBeLessThanOrEqual(3);
  });

  it('is stretched along the line to the hole and squeezed across it', () => {
    const below = tugPose({ x: 0, y: 200 }, 50, 50, 0);

    expect(below.angle).toBeCloseTo(Math.PI / 2, 10);
    expect(below.stretch).toBeCloseTo(1.22, 10);
    expect(below.squash).toBeCloseTo(0.9, 10);
    expect(tugPose({ x: 0, y: 200 }, 42.5, 50, 0).stretch).toBeCloseTo(1 + 0.22 / 4, 10);
  });

  it('keeps the shape of a box beside the hole, longer and thinner', () => {
    const shape = tide({ x: 300, y: 0, angle: 0, stretch: 1.2, squash: 0.9 }, 100, 40);

    expect(shape.acrossX).toBeCloseTo(120, 10);
    expect(shape.acrossY).toBeCloseTo(0, 10);
    expect(shape.downX).toBeCloseTo(0, 10);
    expect(shape.downY).toBeCloseTo(36, 10);
  });

  it('makes a box below the hole taller and narrower', () => {
    const shape = tide({ x: 0, y: 300, angle: Math.PI / 2, stretch: 1.2, squash: 0.9 }, 100, 40);

    expect(shape.acrossX).toBeCloseTo(90, 10);
    expect(shape.downY).toBeCloseTo(48, 10);
  });

  it('shears a box that sits on a diagonal', () => {
    const shape = tide({ x: 200, y: 200, angle: Math.PI / 4, stretch: 1.2, squash: 0.8 }, 100, 100);

    expect(shape.acrossX).toBeCloseTo(100, 10);
    expect(shape.acrossY).toBeCloseTo(20, 10);
    expect(shape.downX).toBeCloseTo(20, 10);
    expect(shape.downY).toBeCloseTo(100, 10);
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
