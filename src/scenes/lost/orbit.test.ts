import { describe, expect, it } from 'vitest';
import { ENERGY, FALL_STRIDE, MOMENTUM, PHASE, RADIUS, SPEED, advanceFalls, captureMomentum, frozen, orbitFromRest, redshift, restEnergy } from './orbit';
import { HORIZON, lapse } from './spacetime';

const FAR = 1e9;

function fallFrom(radius: number, momentum: number): Float64Array {
  return Float64Array.from([radius, 0, 0, restEnergy(radius, momentum), momentum]);
}

function radialSpeed(falls: Float64Array): number {
  const radius = falls[RADIUS];
  const energy = falls[ENERGY];
  const momentum = falls[MOMENTUM];
  return -Math.sqrt(energy ** 2 - (1 - HORIZON / radius) * (1 + momentum ** 2 / radius ** 2));
}

describe('the energy of a piece at rest', () => {
  it('is what a hovering clock measures when the piece does not turn', () => {
    expect(restEnergy(8, 0)).toBeCloseTo(lapse(8), 12);
  });

  it('is higher when the piece swings around the hole', () => {
    expect(restEnergy(8, 3)).toBeGreaterThan(restEnergy(8, 0));
  });
});

describe('the swing that still ends in the hole', () => {
  it('is four for a piece that falls from very far away', () => {
    expect(captureMomentum(1)).toBeCloseTo(4, 6);
  });

  it('is that of the innermost stable orbit for a piece with little energy', () => {
    expect(captureMomentum(0.9)).toBeCloseTo(Math.sqrt(12), 12);
    expect(captureMomentum(Math.sqrt(8 / 9))).toBeCloseTo(Math.sqrt(12), 12);
  });

  it('grows with the energy of the piece', () => {
    expect(captureMomentum(0.97)).toBeGreaterThan(captureMomentum(0.95));
    expect(captureMomentum(0.97)).toBeLessThan(4);
  });

  it('is never quite reached by a piece let go from rest', () => {
    for (const radius of [5, 9, 24, 55]) {
      const orbit = orbitFromRest(radius, 0.97);

      expect(orbit.energy).toBeCloseTo(restEnergy(radius, orbit.momentum), 12);
      expect(orbit.momentum).toBeCloseTo(captureMomentum(orbit.energy) * 0.97, 6);
    }
  });
});

describe('a piece falling in', () => {
  it('keeps its energy all the way down', () => {
    const { momentum } = orbitFromRest(24, 0.95);
    const falls = fallFrom(24, momentum);
    for (let step = 0; step < 1500; step++) {
      advanceFalls(falls, 0.5);
      if (falls[RADIUS] < 4) break;
    }

    expect(falls[RADIUS]).toBeLessThan(4);
    expect(falls[SPEED]).toBeCloseTo(radialSpeed(falls), 4);
  });

  it('swings around the hole on the way', () => {
    const { momentum } = orbitFromRest(24, 0.98);
    const falls = fallFrom(24, momentum);
    advanceFalls(falls, 400);

    expect(falls[PHASE]).toBeGreaterThan(Math.PI);
  });

  it('drops straight in when it does not swing', () => {
    const falls = fallFrom(10, 0);
    advanceFalls(falls, 20);

    expect(falls[PHASE]).toBe(0);
    expect(falls[RADIUS]).toBeLessThan(10);
    expect(falls[SPEED]).toBeLessThan(0);
  });

  it('seems to freeze at the horizon for whoever watches from outside', () => {
    const falls = fallFrom(8, 0);
    advanceFalls(falls, 300);

    expect(falls[RADIUS]).toBeGreaterThanOrEqual(HORIZON);
    expect(frozen(falls[RADIUS])).toBe(true);
    expect(frozen(8)).toBe(false);
  });

  it('moves every piece of a batch', () => {
    const falls = new Float64Array(FALL_STRIDE * 2);
    falls.set(fallFrom(12, 0), 0);
    falls.set(fallFrom(9, 0), FALL_STRIDE);
    advanceFalls(falls, 5);

    expect(falls[RADIUS]).toBeLessThan(12);
    expect(falls[FALL_STRIDE + RADIUS]).toBeLessThan(9);
  });
});

describe('the colour of a falling piece', () => {
  const still = { radius: 8, speed: 0, energy: lapse(8), momentum: 0, impact: 0, outward: true, alignment: 0 };

  it('reddens with depth even when the piece hovers', () => {
    expect(redshift(still, FAR)).toBeCloseTo(lapse(8), 8);
    expect(redshift(still, 20)).toBeCloseTo(lapse(8) / lapse(20), 12);
  });

  it('reddens further as the piece dives away from the camera', () => {
    const diving = { ...still, energy: 1, speed: -Math.sqrt(2 / 8) };

    expect(redshift(diving, FAR)).toBeCloseTo(1 - Math.sqrt(2 / 8), 8);
  });

  it('is bluer on the side that swings towards the camera', () => {
    const swinging = { ...still, energy: restEnergy(8, 3), momentum: 3, impact: 6 };

    expect(redshift({ ...swinging, alignment: 1 }, FAR)).toBeGreaterThan(redshift({ ...swinging, alignment: 0 }, FAR));
    expect(redshift({ ...swinging, alignment: -1 }, FAR)).toBeLessThan(redshift({ ...swinging, alignment: 0 }, FAR));
  });

  it('is dimmer for light that had to dive past the hole first', () => {
    const diving = { ...still, energy: 1, speed: -Math.sqrt(2 / 8), impact: 5.5 };

    expect(redshift({ ...diving, outward: false }, FAR)).toBeGreaterThan(redshift({ ...diving, outward: true }, FAR));
  });

  it('is black at the horizon', () => {
    expect(redshift({ ...still, radius: HORIZON }, FAR)).toBe(0);
  });
});
