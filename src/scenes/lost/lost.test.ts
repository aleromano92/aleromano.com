import { describe, expect, it } from 'vitest';
import { fallDelay, fallPose, fallProgress, fallTurn, spelledAddress, stretchedLetter } from './fall';
import { flowCount, flowExpired, flowGlow, flowTone, spawnFlow, trailOffsets, type FlowParticle } from './flow';
import { flowLines, resample, type FlowLine } from './lines';
import { driftStar, farStarCount, farStarShare, lensStar, nearStarCount, seedSky } from './sky';

const TONES = ['hot', 'mid', 'edge'] as const;
const steady = (value: number) => () => value;

function sequence(values: number[]) {
  let index = 0;
  return () => values[index++ % values.length];
}

function line(overrides: Partial<FlowLine> = {}): FlowLine {
  return { xy: [0, 0, 1, 0, 2, 0, 3, 0, 4, 0], count: 5, step: 1, closed: true, u: 0.5, direction: -1, ...overrides };
}

function particle(overrides: Partial<FlowParticle> = {}): FlowParticle {
  return { line: line(), position: 1, speed: 1, length: 3, life: 2, age: 1, width: 1, alpha: 0.8, tone: 'hot', ...overrides };
}

describe('resampling a curve', () => {
  it('spaces the points evenly along a closed outline', () => {
    const square = resample([[0, 0], [4, 0], [4, 4], [0, 4]], true, 8);

    expect(square.xy).toEqual([0, 0, 2, 0, 4, 0, 4, 2, 4, 4, 2, 4, 0, 4, 0, 2]);
    expect(square.step).toBe(2);
    expect(square.count).toBe(8);
    expect(square.closed).toBe(true);
  });

  it('keeps both ends of an open curve', () => {
    const open = resample([[0, 0], [10, 0], [10, 10]], false, 5);

    expect(open.xy).toEqual([0, 0, 5, 0, 10, 0, 10, 5, 10, 10]);
    expect(open.step).toBe(4);
    expect(open.closed).toBe(false);
  });

  it('survives two points on the same spot', () => {
    const still = resample([[1, 1], [1, 1], [3, 1]], false, 3);

    expect(still.xy).toEqual([1, 1, 2, 1, 3, 1]);
  });
});

describe('the lines light flows along', () => {
  const lines = flowLines(([x, y]) => [100 + x * 10, 50 + y * 10]);

  it('are eighteen loops around the hole and seven arcs across its near side', () => {
    expect(lines).toHaveLength(25);
    expect(lines.filter((flow) => flow.closed)).toHaveLength(18);
    expect(lines.filter((flow) => !flow.closed)).toHaveLength(7);
  });

  it('run backwards around the hole and forwards across the front', () => {
    expect(lines.filter((flow) => flow.closed).every((flow) => flow.direction === -1)).toBe(true);
    expect(lines.filter((flow) => !flow.closed).every((flow) => flow.direction === 1)).toBe(true);
  });

  it('go from the innermost to the outermost streamline, with more points further out', () => {
    expect(lines[0].u).toBeCloseTo(0.04, 10);
    expect(lines[17].u).toBeCloseTo(1, 10);
    expect(lines[18].u).toBeCloseTo(0.08, 10);
    expect(lines[24].u).toBeCloseTo(1, 10);
    expect(lines[0].count).toBe(210);
    expect(lines[17].count).toBe(460);
    expect(lines[18].count).toBe(106);
    expect(lines[24].count).toBe(290);
  });

  it('are placed in the pixels of the stage', () => {
    expect(lines[0].xy[0]).toBeCloseTo(100 + 1.571416 * 10, 3);
    expect(lines[0].xy[1]).toBeCloseTo(51, 6);
  });
});

describe('a streak of light', () => {
  it('counts more streaks on a wider stage, within limits', () => {
    expect(flowCount(100)).toBe(170);
    expect(flowCount(600)).toBe(300);
    expect(flowCount(2000)).toBe(440);
  });

  it('is hottest near the hole and reddest at the rim', () => {
    expect(flowTone(0.1, TONES)).toBe('hot');
    expect(flowTone(0.3, TONES)).toBe('mid');
    expect(flowTone(0.64, TONES)).toBe('mid');
    expect(flowTone(0.65, TONES)).toBe('edge');
  });

  it('starts at the head of its life, or part way through when the scene is seeded', () => {
    const lines = [line({ u: 0.1 }), line({ u: 0.9 })];
    const fresh = spawnFlow(lines, 10, TONES, steady(0.5), false);
    const seeded = spawnFlow(lines, 10, TONES, steady(0.5), true);

    expect(fresh.age).toBe(0);
    expect(seeded.age).toBeCloseTo(seeded.life / 2, 10);
    expect(fresh.life).toBeCloseTo(2.85, 10);
    expect(fresh.position).toBe(2.5);
    expect(fresh.width).toBeCloseTo(1.15, 10);
    expect(fresh.alpha).toBeCloseTo(0.575, 10);
  });

  it('prefers the inner lines, where it is faster, longer and hotter', () => {
    const lines = [line({ u: 0.1 }), line({ u: 0.9 })];
    const inner = spawnFlow(lines, 10, TONES, steady(0.5), false);
    const outer = spawnFlow(lines, 10, TONES, steady(0.9), false);

    expect(inner.line).toBe(lines[0]);
    expect(outer.line).toBe(lines[1]);
    expect(inner.tone).toBe('hot');
    expect(outer.tone).toBe('edge');
    expect(inner.speed).toBeCloseTo(10 * (0.55 + 1.9 * 0.9 ** 1.4), 10);
    expect(inner.length).toBe(Math.round(13.5 * 1.5));
    expect(inner.speed).toBeGreaterThan(outer.speed * 0.5);
  });

  it('ends with its life, or when it runs off an open line', () => {
    expect(flowExpired(particle({ age: 2 }))).toBe(true);
    expect(flowExpired(particle({ age: 1.99 }))).toBe(false);
    expect(flowExpired(particle({ position: -0.1 }))).toBe(false);
    expect(flowExpired(particle({ line: line({ closed: false }), position: -0.1 }))).toBe(true);
    expect(flowExpired(particle({ line: line({ closed: false }), position: 4.1 }))).toBe(true);
    expect(flowExpired(particle({ line: line({ closed: false }), position: 4 }))).toBe(false);
    expect(flowExpired(particle({ line: line({ closed: false }), position: 0 }))).toBe(false);
  });

  it('glows brightest in the middle of its life', () => {
    expect(flowGlow(particle({ age: 1 }))).toBeCloseTo(0.8, 10);
    expect(flowGlow(particle({ age: 0 }))).toBeCloseTo(0, 10);
    expect(flowGlow(particle({ age: 0.5 }))).toBeCloseTo(0.8 * Math.SQRT1_2, 10);
  });

  it('trails behind its head, wrapping around a closed line', () => {
    expect(trailOffsets(particle({ position: 1.4 }), 3)).toEqual([2, 4, 6, 8]);
    expect(trailOffsets(particle({ position: 4, line: line({ direction: 1 }) }), 2)).toEqual([8, 6, 4]);
  });

  it('cuts its trail at the end of an open line', () => {
    const open = line({ closed: false, direction: 1 });

    expect(trailOffsets(particle({ position: 1, line: open }), 3)).toEqual([2, 0]);
    expect(trailOffsets(particle({ position: 4, line: line({ closed: false }) }), 2)).toEqual([8]);
  });
});

describe('the star field behind the hole', () => {
  const size = { width: 1000, height: 600, scale: 50 };
  const star = { x: 800, y: 300, radius: 1, alpha: 0.6, speed: 5, phase: 0 };

  it('has more stars on a larger sky, within limits', () => {
    expect(nearStarCount(800, 400)).toBe(100);
    expect(nearStarCount(4000, 2000)).toBe(260);
    expect(farStarCount(1600, 800)).toBe(400);
    expect(farStarCount(4000, 2000)).toBe(700);
  });

  it('seeds stars inside the sky', () => {
    const stars = seedSky(800, 400, sequence([0.25, 0.5, 0.75]));

    expect(stars).toHaveLength(100);
    expect(stars[0]).toEqual({ x: 200, y: 200, radius: 1.25, alpha: 0.4125, speed: 7, phase: 4.71 });
  });

  it('pushes the image of a star away from the hole', () => {
    const lensed = lensStar(star, size, 0);

    expect(lensed.angle).toBe(0);
    expect(lensed.image).toBeCloseTo((300 + Math.sqrt(300 * 300 + 4 * 77.5 * 77.5)) / 2, 6);
    expect(lensed.image).toBeGreaterThan(300);
    expect(lensed.smeared).toBe(false);
  });

  it('smears a star into an arc and adds its echo when it passes close to the hole', () => {
    const close = lensStar({ ...star, x: 520, radius: 1.5 }, size, 0);

    expect(close.smeared).toBe(true);
    expect(close.echo).toBeGreaterThan(size.scale * 1.04);
    expect(close.echoAlpha).toBeGreaterThan(0);
    expect(lensStar(star, size, 0).echo).toBe(0);
  });

  it('twinkles over time and fades towards the edge of the sky', () => {
    const quarter = Math.PI / 2 / 0.0012;

    expect(lensStar(star, size, quarter).alpha).toBeGreaterThan(lensStar(star, size, 0).alpha);
    expect(lensStar({ ...star, x: 990 }, size, 0).alpha).toBeLessThan(lensStar({ ...star, x: 900 }, size, 0).alpha);
    expect(lensStar({ ...star, x: 1000 }, size, 0).alpha).toBe(0);
    expect(lensStar({ ...star, y: 0 }, size, 0).alpha).toBe(0);
  });

  it('drifts stars to the left and brings them back on the right', () => {
    const drifting = { ...star, x: 2 };
    driftStar(drifting, 0.2, size, steady(0.5));
    expect(drifting.x).toBe(1);
    expect(drifting.y).toBe(300);

    driftStar(drifting, 1, size, steady(0.25));
    expect(drifting.x).toBe(1000);
    expect(drifting.y).toBe(150);
  });

  it('keeps the far stars out of the area the near sky covers', () => {
    const hole = { x: 500, y: 300, width: 400, height: 200 };

    expect(farStarShare(500, 300, hole)).toBe(0);
    expect(farStarShare(640, 300, hole)).toBe(0);
    expect(farStarShare(670, 300, hole)).toBeCloseTo(0.5, 10);
    expect(farStarShare(700, 300, hole)).toBe(1);
    expect(farStarShare(500, 385, hole)).toBeCloseTo(0.5, 10);
    expect(farStarShare(900, 300, hole)).toBe(1);
  });
});

describe('the address falling into the hole', () => {
  it('is spelled whole when short and cut with an ellipsis when long', () => {
    expect(spelledAddress('/posts/lost')).toBe('/posts/lost');
    expect(spelledAddress('/'.padEnd(30, 'a'))).toHaveLength(30);
    expect(spelledAddress('/'.padEnd(30, 'a')).endsWith('a')).toBe(true);
    expect(spelledAddress('/'.padEnd(31, 'a'))).toBe(`${'/'.padEnd(29, 'a')}…`);
  });

  it('lets the last character fall first, 70ms apart, after 0.8 seconds', () => {
    expect(fallDelay(4, 5)).toBe(800);
    expect(fallDelay(3, 5)).toBe(870);
    expect(fallDelay(0, 5)).toBe(1080);
  });

  it('takes 2.4 seconds to fall once it starts', () => {
    expect(fallProgress(500, 800)).toBe(0);
    expect(fallProgress(800, 800)).toBe(0);
    expect(fallProgress(2000, 800)).toBe(0.5);
    expect(fallProgress(3200, 800)).toBe(1);
    expect(fallProgress(9000, 800)).toBe(1);
  });

  it('starts where the character stands, untouched', () => {
    const pose = fallPose({ x: 300, y: -40, delay: 0 }, 0, 50);

    expect(pose.x).toBeCloseTo(300, 6);
    expect(pose.y).toBeCloseTo(-40, 6);
    expect(pose.stretch).toBe(1);
    expect(pose.squash).toBe(1);
    expect(pose.opacity).toBe(1);
    expect(pose.burn).toBe(0);
  });

  it('ends at the horizon, stretched thin, burnt and invisible', () => {
    const pose = fallPose({ x: 300, y: -40, delay: 0 }, 1, 50);

    expect(Math.hypot(pose.x, pose.y / 0.55)).toBeCloseTo(0.55 * 50, 6);
    expect(pose.squash).toBeCloseTo(0.0625, 10);
    expect(pose.stretch).toBeCloseTo(0.85, 10);
    expect(pose.opacity).toBe(0);
    expect(pose.burn).toBe(1);
  });

  it('spirals inwards on the way', () => {
    const start = { x: 300, y: 0, delay: 0 };
    const radii = [0, 0.25, 0.5, 0.75, 1].map((progress) => {
      const pose = fallPose(start, progress, 50);
      return Math.hypot(pose.x, pose.y);
    });

    expect(radii).toEqual([...radii].sort((a, b) => b - a));
    expect(fallPose(start, 0.5, 50).y).not.toBeCloseTo(0, 3);
    expect(fallPose(start, 0.5, 50).opacity).toBeGreaterThan(0);
    expect(fallPose(start, 0.5, 50).opacity).toBeLessThanOrEqual(1);
    expect(fallPose(start, 0.5, 50).burn).toBeCloseTo(0.5 ** 1.3, 10);
  });

  it('turns to face its path during the first third of the fall', () => {
    expect(fallTurn(0)).toBe(0);
    expect(fallTurn(0.15)).toBeCloseTo(0.25, 10);
    expect(fallTurn(0.3)).toBe(1);
    expect(fallTurn(0.9)).toBe(1);
  });
});

describe('the last signal line', () => {
  it('spreads and fades its letters more and more towards the end', () => {
    expect(stretchedLetter(0, 11)).toEqual({ letterSpacing: '0.000em', opacity: '1.000', burn: '0.000' });
    expect(stretchedLetter(10, 11)).toEqual({ letterSpacing: '0.900em', opacity: '0.180', burn: '1.000' });
    expect(stretchedLetter(5, 11)).toEqual({
      letterSpacing: `${(0.5 ** 2.4 * 0.9).toFixed(3)}em`,
      opacity: (1 - 0.82 * 0.5 ** 1.6).toFixed(3),
      burn: (0.5 ** 1.4).toFixed(3),
    });
  });

  it('leaves a single character as it is', () => {
    expect(stretchedLetter(0, 1)).toEqual({ letterSpacing: '0.000em', opacity: '1.000', burn: '0.000' });
  });
});
