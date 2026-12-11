import { describe, expect, it } from 'vitest';
import {
  CRITICAL_IMPACT,
  HORIZON,
  INNERMOST_STABLE_ORBIT,
  PHOTON_SPHERE,
  cameraRadiusForShadow,
  discFlux,
  impactParameter,
  lapse,
  shadowAngle,
} from './spacetime';

describe('the geometry around the hole', () => {
  it('measures every length in units of the mass of the hole', () => {
    expect(HORIZON).toBe(2);
    expect(PHOTON_SPHERE).toBe(3);
    expect(INNERMOST_STABLE_ORBIT).toBe(6);
    expect(CRITICAL_IMPACT).toBeCloseTo(Math.sqrt(27), 12);
  });

  it('slows a hovering clock down to a stop at the horizon', () => {
    expect(lapse(1e9)).toBeCloseTo(1, 8);
    expect(lapse(8)).toBeCloseTo(Math.sqrt(0.75), 12);
    expect(lapse(HORIZON)).toBe(0);
    expect(lapse(1)).toBe(0);
  });
});

describe('the shadow a hovering camera sees', () => {
  it('is as wide as the critical impact parameter from far away', () => {
    expect(Math.tan(shadowAngle(1e6)) * 1e6).toBeCloseTo(CRITICAL_IMPACT, 4);
  });

  it('grows as the camera comes closer and covers half the sky from the photon sphere', () => {
    expect(shadowAngle(10)).toBeGreaterThan(shadowAngle(60));
    expect(shadowAngle(PHOTON_SPHERE)).toBeCloseTo(Math.PI / 2, 6);
  });

  it('tells how close the camera is from the size of the shadow', () => {
    for (const radius of [5, 12, 60, 400]) {
      expect(cameraRadiusForShadow(Math.tan(shadowAngle(radius)))).toBeCloseTo(radius, 6);
    }
  });

  it('never brings the camera down to the photon sphere', () => {
    expect(cameraRadiusForShadow(1e9)).toBeGreaterThan(PHOTON_SPHERE);
    expect(cameraRadiusForShadow(1e9)).toBeLessThan(PHOTON_SPHERE + 0.1);
  });

  it('gives the ray on the edge of the shadow the critical impact parameter', () => {
    expect(impactParameter(60, shadowAngle(60))).toBeCloseTo(CRITICAL_IMPACT, 10);
    expect(impactParameter(60, 0)).toBe(0);
  });
});

describe('the heat of the disc', () => {
  it('is nil inside the innermost stable orbit', () => {
    expect(discFlux(INNERMOST_STABLE_ORBIT)).toBe(0);
    expect(discFlux(4)).toBe(0);
  });

  it('peaks a little outside it and fades with distance', () => {
    const peak = (49 / 36) * INNERMOST_STABLE_ORBIT;

    expect(discFlux(peak)).toBeGreaterThan(discFlux(peak - 0.2));
    expect(discFlux(peak)).toBeGreaterThan(discFlux(peak + 0.2));
    expect(discFlux(20)).toBeGreaterThan(discFlux(40));
  });
});
