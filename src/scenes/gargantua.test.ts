import { describe, expect, it } from 'vitest';
import { DISC_Y, discShape, frontArc, streamline } from './gargantua';

const rounded = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => [Number(x.toFixed(6)) + 0, Number(y.toFixed(6)) + 0]);

describe('the shape of the disc', () => {
  it('grows wider, thicker and looser from the inner to the outer streamline', () => {
    const inner = discShape(0);
    const outer = discShape(1);

    expect(inner).toEqual({ haloRadius: 1.09, haloDrop: 0.02, length: 1.45, thickness: 0.025, blend: 0.22 });
    expect(outer.haloRadius).toBeCloseTo(1.69, 10);
    expect(outer.haloDrop).toBeCloseTo(0.26, 10);
    expect(outer.length).toBeCloseTo(3.65, 10);
    expect(outer.thickness).toBeCloseTo(0.11, 10);
    expect(outer.blend).toBeCloseTo(1.02, 10);
  });

  it('matches the Mark half way out', () => {
    const middle = discShape(0.5);

    expect(middle.haloRadius).toBeCloseTo(1.379781, 6);
    expect(middle.length).toBeCloseTo(2.628951, 6);
    expect(middle.thickness).toBeCloseTo(0.0675, 10);
  });
});

describe('a streamline around the black hole', () => {
  it('traces the outline the Mark was drawn from', () => {
    expect(rounded(streamline(0.5, 8))).toEqual([
      [2.628951, 0.1],
      [1.20464, 0.571487],
      [0, 1.239781],
      [-1.20464, 0.571487],
      [-2.628951, 0.1],
      [-1.357213, -0.431203],
      [0, -1.519781],
      [1.357213, -0.431203],
    ]);
  });

  it('hugs the hole more tightly near the centre', () => {
    expect(rounded(streamline(0.04, 4))).toEqual([
      [1.571416, 0.1],
      [0, 1.080832],
      [-1.571416, 0.1],
      [0, -1.140032],
    ]);
  });

  it('has as many points as asked, 240 unless told otherwise', () => {
    expect(streamline(0.3, 12)).toHaveLength(12);
    expect(streamline(0.3)).toHaveLength(240);
  });

  it('is symmetric left to right', () => {
    const points = streamline(0.7, 16);

    for (let index = 1; index < 8; index++) {
      expect(points[index][0]).toBeCloseTo(-points[8 - index][0], 6);
      expect(points[index][1]).toBeCloseTo(points[8 - index][1], 6);
    }
  });
});

describe('the near side of the disc', () => {
  it('sweeps from one tip to the other, bulging towards the viewer', () => {
    expect(rounded(frontArc(0.5, 4))).toEqual([
      [-2.628951, 0.1],
      [-1.858949, 0.244998],
      [0, 0.305058],
      [1.858949, 0.244998],
      [2.628951, 0.1],
    ]);
  });

  it('starts and ends on the plane of the disc', () => {
    const arc = frontArc(0.2);

    expect(arc).toHaveLength(61);
    expect(arc[0][1]).toBeCloseTo(DISC_Y, 10);
    expect(arc[60][1]).toBeCloseTo(DISC_Y, 10);
  });
});
