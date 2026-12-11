import { describe, expect, it } from 'vitest';
import { FULL_SWEEP, advanceLight, aimLightFan, atlasImpacts, buildLightAtlas, launchSlope, pointOnPage, sight } from './light';
import { CRITICAL_IMPACT, impactParameter, shadowAngle } from './spacetime';

const atlas = buildLightAtlas();
const fan = aimLightFan(atlas, 60);
const viewAngle = (radius: number, sweep: number): number => Math.atan(sight(fan, radius, sweep).tangent);

describe('one step of a light ray', () => {
  it('keeps a ray on the photon sphere going round for ever', () => {
    const [inverse, slope] = advanceLight(1 / 3, 0, 0.1);

    expect(inverse).toBeCloseTo(1 / 3, 12);
    expect(slope).toBeCloseTo(0, 12);
  });

  it('leaves a ray that passes far away almost straight', () => {
    const [inverse, slope] = advanceLight(0, 1e-3, 0.2);

    expect(inverse).toBeCloseTo(Math.sin(0.2) * 1e-3, 7);
    expect(slope).toBeCloseTo(Math.cos(0.2) * 1e-3, 7);
  });

  it('leaves the camera with the turn its viewing angle asks for', () => {
    const angle = 0.4;
    const impact = impactParameter(60, angle);
    const inverse = 1 / 60;

    expect(launchSlope(60, angle) ** 2).toBeCloseTo(1 / impact ** 2 - inverse ** 2 * (1 - 2 * inverse), 10);
    expect(launchSlope(60, Math.PI / 2)).toBeCloseTo(0, 12);
  });
});

describe('the table of rays', () => {
  it('lists them from the centre of the shadow outwards, crowding around its edge', () => {
    const impacts = [...atlasImpacts()];
    const nearest = Math.min(...impacts.map((impact) => Math.abs(impact - CRITICAL_IMPACT)));

    expect(impacts).toEqual([...impacts].sort((a, b) => a - b));
    expect(impacts[0]).toBeGreaterThan(0);
    expect(impacts[impacts.length - 1]).toBeGreaterThan(60);
    expect(nearest).toBeLessThan(1e-5);
  });

  it('lets the rays inside the shadow fall in and turns the others back', () => {
    atlas.impacts.forEach((impact, ray) => {
      if (Math.abs(impact - CRITICAL_IMPACT) < 1e-3) return;
      expect(Number.isFinite(atlas.turning[ray])).toBe(impact > CRITICAL_IMPACT);
    });
  });

  it('stops following a captured ray deep inside the hole', () => {
    expect(atlas.inverseRadius.reduce((deepest, inverse) => Math.max(deepest, inverse), 0)).toBe(2);
  });

  it('bends a distant ray by four over its impact parameter', () => {
    const ray = atlas.impacts.length - 1;
    const row = atlas.inverseRadius.subarray(ray * atlas.columns, (ray + 1) * atlas.columns);
    const leaves = row.findIndex((inverse, column) => column > 0 && inverse <= 0);
    const before = row[leaves - 1];
    const sweep = (leaves - 1 + before / (before - row[leaves])) * atlas.sweepStep;

    expect(sweep - Math.PI).toBeCloseTo(4 / atlas.impacts[ray], 2);
  });
});

describe('aiming the table from where the camera hovers', () => {
  it('keeps the rays that reach the camera, each with its viewing angle', () => {
    expect(fan.rays).toBeGreaterThan(400);
    expect(fan.rays).toBeLessThan(atlas.impacts.length);
    for (const ray of [0, 100, 300, fan.rays - 1]) {
      expect(impactParameter(60, Math.atan2(1, fan.cotangents[ray]))).toBeCloseTo(atlas.impacts[ray], 8);
    }
  });

  it('finds the camera on each ray before the ray turns', () => {
    for (let ray = 0; ray < fan.rays; ray++) {
      expect(fan.cameraColumn[ray]).toBeGreaterThan(0);
      expect(fan.cameraColumn[ray]).toBeLessThanOrEqual(atlas.turning[ray]);
    }
  });
});

describe('placing the page in space', () => {
  it('puts what is seen beside the hole on the plane of the sky', () => {
    const point = pointOnPage(60, 0.3, 6);

    expect(point.sweep).toBeCloseTo(Math.PI / 2, 3);
    expect(point.radius).toBeGreaterThan(60 * Math.tan(0.3) * 0.9);
    expect(point.radius).toBeLessThan(60 * Math.tan(0.3) * 1.1);
  });

  it('puts what is seen in front of the hole on a shell around it', () => {
    const point = pointOnPage(60, 0.03, 6);

    expect(point.radius).toBeCloseTo(6, 1);
    expect(point.sweep).toBeGreaterThan(0);
    expect(point.sweep).toBeLessThan(Math.PI / 2);
  });

  it('puts the very centre on the near side of the shell', () => {
    expect(pointOnPage(60, 0, 6)).toEqual({ radius: 6, sweep: 0 });
  });
});

describe('where a point in space is seen', () => {
  it('sees each point of the page where the page was drawn', () => {
    for (const angle of [0.03, 0.08, 0.15, 0.3, 0.6]) {
      const point = pointOnPage(60, angle, 6);

      expect(viewAngle(point.radius, point.sweep)).toBeCloseTo(angle, 2);
    }
  });

  it('sees a point straight in front of the hole in the centre', () => {
    expect(sight(fan, 10, 0)).toEqual({ tangent: 0, impact: 0, outward: true });
  });

  it('lifts a point behind the hole into a ring wider than the shadow', () => {
    const ring = viewAngle(30, Math.PI);
    const withoutCurvature = Math.sqrt((4 * 30) / (60 * 90));

    expect(ring).toBeGreaterThan(shadowAngle(60));
    expect(ring).toBeGreaterThan(withoutCurvature);
    expect(ring).toBeLessThan(withoutCurvature * 1.3);
  });

  it('shows a mirror image on the other side, hugging the shadow', () => {
    const direct = viewAngle(12, 1.2);
    const mirror = viewAngle(12, FULL_SWEEP - 1.2);

    expect(direct).toBeGreaterThan(mirror);
    expect(mirror).toBeGreaterThan(shadowAngle(60));
    expect(mirror).toBeLessThan(shadowAngle(60) * 1.25);
  });

  it('knows whether the light came straight out or went round the hole first', () => {
    expect(sight(fan, 12, 0.6).outward).toBe(true);
    expect(sight(fan, 12, FULL_SWEEP - 1.2).outward).toBe(false);
  });

  it('carries the impact parameter of the ray it arrived on', () => {
    const seen = sight(fan, 12, 1.2);

    expect(seen.impact).toBeCloseTo(impactParameter(60, Math.atan(seen.tangent)), 2);
  });

  it('does not show what lies behind the camera', () => {
    expect(sight(fan, 300, 0.1).tangent).toBe(Infinity);
  });
});
