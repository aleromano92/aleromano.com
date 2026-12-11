import { describe, expect, it } from 'vitest';
import { calmPace, keepPace, type Pace } from './pace';

const FLOOR = 250_000;
const FULL = 1_600_000;

function run(pace: Pace, frames: readonly number[], scripting = 0.002): Pace {
  return frames.reduce((current, seconds) => keepPace(current, { seconds, scripting }, FLOOR), pace);
}

function repeat(frame: number, times: number): number[] {
  return Array.from({ length: times }, () => frame);
}

describe('keeping the scene smooth', () => {
  it('leaves the picture alone while every frame arrives on time', () => {
    expect(run(calmPace(FULL), repeat(1 / 60, 600)).budget).toBe(FULL);
    expect(run(calmPace(FULL), repeat(1 / 144, 600)).budget).toBe(FULL);
  });

  it('accepts a screen that is simply slower than sixty frames a second', () => {
    expect(run(calmPace(FULL), repeat(1 / 48, 600)).budget).toBe(FULL);
  });

  it('forgives a slow start', () => {
    expect(run(calmPace(FULL), [...repeat(0.05, 10), ...repeat(1 / 60, 600)]).budget).toBe(FULL);
  });

  it('forgives a hiccup now and then', () => {
    const hiccups = Array.from({ length: 600 }, (_, index) => (index % 12 === 0 ? 0.05 : 1 / 60));

    expect(run(calmPace(FULL), hiccups).budget).toBe(FULL);
  });

  it('is not fooled by a late frame and the early one that follows it', () => {
    const uneven = Array.from({ length: 600 }, (_, index) => (index % 2 === 0 ? 0.02 : 0.0133));

    expect(run(calmPace(FULL), uneven).budget).toBe(FULL);
  });

  it('halves the picture when every frame takes two', () => {
    expect(run(calmPace(FULL), repeat(1 / 30, 36)).budget).toBe(FULL / 2);
  });

  it('gives up fewer pixels when only half the frames come late', () => {
    const late = Array.from({ length: 36 }, (_, index) => (index % 2 === 0 ? 1 / 30 : 1 / 60));
    const after = run(calmPace(FULL), late);

    expect(after.budget).toBeGreaterThan(FULL / 2);
    expect(after.budget).toBeLessThan(FULL);
    expect(after.budget % 1).toBe(0);
  });

  it('waits to see what a smaller picture did before giving up more', () => {
    const afterOne = run(calmPace(FULL), repeat(1 / 30, 36));

    expect(run(afterOne, repeat(1 / 30, 35)).budget).toBe(afterOne.budget);
    expect(run(afterOne, repeat(1 / 30, 36)).budget).toBeLessThan(afterOne.budget);
    expect(run(afterOne, repeat(1 / 60, 600)).budget).toBe(afterOne.budget);
  });

  it('keeps its pixels when the page itself is what makes the frames late', () => {
    expect(run(calmPace(FULL), repeat(1 / 30, 600), 0.02).budget).toBe(FULL);
  });

  it('does not count the frame that starts the scene, which has nothing before it', () => {
    const started = calmPace(FULL);

    expect(keepPace(started, { seconds: 0, scripting: 0 }, FLOOR)).toBe(started);
  });

  it('never goes below its floor', () => {
    expect(run(calmPace(FULL), repeat(0.05, 5000)).budget).toBe(FLOOR);
    expect(run(calmPace(200_000), repeat(0.05, 100)).budget).toBe(200_000);
  });
});
