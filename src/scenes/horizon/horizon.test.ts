import { describe, expect, it } from 'vitest';
import { rampValue } from './band';
import { particleSpeed, seedParticles, spawnParticle } from './beams';
import { arcPoint, endAngle, horizonLayout, particleCounts, pull, starCount, streakSteps } from './geometry';
import { seedStars, starAlpha, starDots } from './stars';
import { readTones } from './tones';

function seeded(seed = 42): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const TOKENS: Record<string, string> = {
  '--tone-hot': '255, 250, 226',
  '--tone-body': '255, 200, 70',
  '--tone-edge': '255, 132, 48',
  '--tone-haze': '150, 92, 255',
  '--tone-shine': '255, 206, 120',
  '--tone-white': '255, 255, 255',
  '--tone-star': '255, 240, 205',
  '--tone-near-1': 'n1',
  '--tone-near-2': 'n2',
  '--tone-near-3': 'n3',
  '--tone-far-1': 'f1',
  '--tone-far-2': 'f2',
  '--tone-far-3': 'f3',
  '--tone-under-1': 'u1',
  '--tone-under-2': 'u2',
  '--tone-under-3': 'u3',
  '--tone-under-4': 'u4',
  '--hz-shine': '0.3',
  '--hz-under': '1',
  '--hz-stars': '0',
};
const read = (overrides: Record<string, string> = {}) => (name: string) => ({ ...TOKENS, ...overrides })[name] ?? '';

const desktop = horizonLayout({ width: 1280, height: 800, bandHeight: 400, rem: 16, glowX: 900 });
const phone = horizonLayout({ width: 390, height: 844, bandHeight: 300, rem: 16, glowX: 195 });

describe('horizonLayout', () => {
  it('follows the same circle as the CSS ring', () => {
    expect(desktop.radius).toBe(2048);
    expect(desktop.cx).toBeCloseTo(588.8, 6);
    expect(desktop.cy).toBe(800 - 36 - 2048);
    expect(desktop.top).toBe(400);
  });

  it('never lets the circle get smaller than 100rem', () => {
    expect(phone.radius).toBe(1600);
  });

  it('runs the arc a little past both edges of the hero', () => {
    const left = arcPoint(desktop, 0, desktop.start);
    const right = arcPoint(desktop, 0, endAngle(desktop));
    expect(left.x).toBeCloseTo(-80, 6);
    expect(right.x).toBeCloseTo(1280 + 80, 6);
  });

  it('puts the brightest point where the portrait stands', () => {
    expect(arcPoint(desktop, 0, desktop.glowAngle).x).toBeCloseTo(900, 6);
    expect(desktop.glowArc).toBeCloseTo(desktop.radius * (desktop.glowAngle - desktop.start), 6);
  });

  it('scales its spreads with the window, inside limits', () => {
    expect(desktop.unit).toBe(1);
    expect(phone.unit).toBe(0.62);
    expect(phone.reach).toBe(0.5);
    expect(phone.sigma).toBe(110);
    expect(phone.glowSigma).toBe(200);
    expect(horizonLayout({ width: 2560, height: 1440, bandHeight: 600, rem: 16, glowX: 1800 }).unit).toBe(1.2);
  });
});

describe('pull', () => {
  it('is strongest at the glow and fades with distance', () => {
    expect(pull(desktop.glowArc, desktop)).toBe(1);
    expect(pull(desktop.glowArc + desktop.sigma, desktop)).toBeCloseTo(0.5, 6);
    expect(pull(desktop.glowArc + 10 * desktop.sigma, desktop)).toBeLessThan(0.02);
  });
});

describe('arcPoint', () => {
  it('moves a lane towards the centre of the circle', () => {
    const outer = arcPoint(desktop, 0, 0);
    const inner = arcPoint(desktop, 20, 0);
    expect(outer.x).toBeCloseTo(desktop.cx, 6);
    expect(outer.y - inner.y).toBeCloseTo(20, 6);
  });
});

describe('streakSteps', () => {
  it('uses one segment for every 48 pixels of arc, at least one', () => {
    expect(streakSteps(desktop, 0, 0)).toBe(1);
    expect(streakSteps(desktop, 0, 96 / desktop.radius)).toBe(2);
    expect(streakSteps(desktop, 0, 100 / desktop.radius)).toBe(3);
  });
});

describe('particle and star counts', () => {
  it('grow with the window inside limits', () => {
    expect(particleCounts(390)).toEqual({ filaments: 34, loose: 60 });
    expect(particleCounts(1280)).toEqual({ filaments: 90, loose: 192 });
    expect(particleCounts(2560)).toEqual({ filaments: 100, loose: 230 });
    expect(starCount(1280, 800)).toBe(114);
  });
});

describe('readTones', () => {
  it('reads the scene colours from the tokens', () => {
    const tones = readTones(read());
    expect(tones.hot).toBe('255, 250, 226');
    expect(tones.near).toEqual(['n1', 'n2', 'n3']);
    expect(tones.far).toEqual(['f1', 'f2', 'f3']);
    expect(tones.shineGain).toBe(0.3);
    expect(tones.stars).toBe(false);
  });

  it('paints the warm glow under the band only where the theme asks for it', () => {
    const light = readTones(read());
    expect(light.under.map((layer) => layer.tone)).toEqual(['u1', 'u2', 'u3', 'u4']);
    expect(light.under[0]).toMatchObject({ lane: 40, lineWidth: 110, blur: 60 });
    const dark = readTones(read({ '--hz-under': '0', '--hz-stars': '1' }));
    expect(dark.under).toEqual([]);
    expect(dark.stars).toBe(true);
  });

  it('falls back to no shine when the token is missing', () => {
    expect(readTones(read({ '--hz-shine': '' })).shineGain).toBe(0);
  });
});

describe('rampValue', () => {
  const ramp = { tone: 't', alpha: 1, floor: 0.2, power: 1 };

  it('peaks at the glow and settles on the floor far away', () => {
    expect(rampValue(desktop.glowX, ramp, desktop)).toBe(1);
    expect(rampValue(desktop.glowX + 100 * desktop.glowSigma, ramp, desktop)).toBeCloseTo(0.2, 3);
  });

  it('ripples when it has a wave', () => {
    const wave = { frequency: 0.01, phase: 0 };
    const crest = rampValue(Math.PI / 2 / 0.01, { ...ramp, floor: 1, wave }, desktop);
    const trough = rampValue((3 * Math.PI) / 2 / 0.01, { ...ramp, floor: 1, wave }, desktop);
    expect(crest).toBeCloseTo(1, 6);
    expect(trough).toBeCloseTo(0, 6);
  });
});

describe('particles', () => {
  const tones = readTones(read());

  it('seeds filaments first, then loose particles', () => {
    const particles = seedParticles(desktop, tones, seeded());
    expect(particles).toHaveLength(282);
    expect(particles.filter((particle) => particle.filament)).toHaveLength(90);
    expect(particles[0].filament).toBe(true);
    expect(particles[281].filament).toBe(false);
  });

  it('gives filaments a length and the warm palette', () => {
    const random = seeded(7);
    for (let index = 0; index < 50; index++) {
      const particle = spawnParticle(true, false, desktop, tones, random);
      expect(particle.length).toBeGreaterThan(0);
      expect(tones.near).toContain(particle.tone);
      expect(particle.done).toBe(0);
      expect(particle.travel).toBeGreaterThanOrEqual(180);
      expect(particle.travel).toBeLessThanOrEqual(460);
    }
  });

  it('keeps loose particles off the band and lets them take far colours', () => {
    const random = seeded(11);
    const particles = Array.from({ length: 200 }, () => spawnParticle(false, true, desktop, tones, random));
    expect(particles.every((particle) => particle.length === 0 && particle.lane >= 16 * desktop.reach)).toBe(true);
    expect(particles.some((particle) => tones.far.includes(particle.tone))).toBe(true);
    expect(particles.every((particle) => particle.done >= 0 && particle.done <= particle.travel)).toBe(true);
  });

  it('starts every particle half a journey before its place on the arc', () => {
    const particle = spawnParticle(true, false, desktop, tones, seeded(3));
    expect(particle.arc + particle.travel / 2).toBeGreaterThanOrEqual(-40);
    expect(particle.arc + particle.travel / 2).toBeLessThanOrEqual(desktop.span);
  });

  it('moves faster near the glow', () => {
    const base = spawnParticle(true, false, desktop, tones, seeded(5));
    const near = particleSpeed({ ...base, arc: desktop.glowArc }, desktop);
    const far = particleSpeed({ ...base, arc: desktop.glowArc + 20 * desktop.sigma }, desktop);
    expect(near).toBeCloseTo(base.base * 6.5, 6);
    expect(far).toBeLessThan(base.base * 1.1);
  });
});

describe('stars', () => {
  it('are seeded only where the theme shows them', () => {
    expect(seedStars(desktop, false, seeded())).toEqual([]);
    const stars = seedStars(desktop, true, seeded());
    expect(stars).toHaveLength(114);
    expect(stars.every((star) => star.x <= 1280 && star.y <= 720 && star.radius >= 0.4 && star.radius <= 1.4)).toBe(true);
  });

  it('stay faint', () => {
    expect(starAlpha({ x: 0, y: 0, radius: 1, phase: Math.PI / 2 })).toBeCloseTo(0.5, 6);
    expect(starAlpha({ x: 0, y: 0, radius: 1, phase: -Math.PI / 2 })).toBeCloseTo(0.16, 6);
  });

  it('become one dot each, placed, sized and dimmed as seeded', () => {
    const dots = starDots([
      { x: 12.345, y: 678.91, radius: 0.456, phase: Math.PI / 2 },
      { x: 1000, y: 0.04, radius: 1.4, phase: -Math.PI / 2 },
    ]);

    expect(dots).toBe(
      '<circle cx="12.3" cy="678.9" r="0.46" fill-opacity="0.50"/>' +
        '<circle cx="1000.0" cy="0.0" r="1.40" fill-opacity="0.16"/>',
    );
    expect(starDots([])).toBe('');
  });
});
