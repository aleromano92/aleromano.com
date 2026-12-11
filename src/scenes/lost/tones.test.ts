import { describe, expect, it } from 'vitest';
import { SPACE_FRAGMENT } from './shaders';
import { linearTone } from './space';
import { plainTint } from './veil';

describe('turning a Token into a colour for the renderer', () => {
  it('gives linear light to the ray tracer', () => {
    const [red, green, blue] = linearTone('255, 128, 0');

    expect(red).toBe(1);
    expect(green).toBeCloseTo((128 / 255) ** 2.2, 12);
    expect(blue).toBe(0);
  });

  it('gives the plain colour to the falling pieces', () => {
    expect(plainTint('255, 51, 0')).toEqual([1, 0.2, 0]);
  });

  it('reads a missing Token as black', () => {
    expect(linearTone('')).toEqual([0, 0, 0]);
    expect(plainTint('')).toEqual([0, 0, 0]);
  });
});

describe('the ray tracer', () => {
  it('takes the geometry of the hole from the tested numbers', () => {
    expect(SPACE_FRAGMENT).toContain('const float HORIZON = 2.000000000e+0;');
    expect(SPACE_FRAGMENT).toContain('const float DISC_INNER = 6.000000000e+0;');
    expect(SPACE_FRAGMENT).toContain('const float CRITICAL = 5.196152423e+0;');
    expect(SPACE_FRAGMENT).toMatch(/const float FLUX_PEAK = 2\.6228\d+e-4;/);
  });
});
