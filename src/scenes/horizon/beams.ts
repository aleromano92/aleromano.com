import { between, pick, rgba, type Random } from '../canvas';
import { arcPoint, particleCounts, pull, streakSteps, type HorizonLayout } from './geometry';
import type { HorizonTones } from './tones';

export interface Particle {
  filament: boolean;
  travel: number;
  lane: number;
  base: number;
  size: number;
  alpha: number;
  length: number;
  done: number;
  arc: number;
  tone: string;
}

const SPAWN_MARGIN = 40;

function spawnArc(layout: HorizonLayout, random: Random): number {
  const nearGlow = random() < 0.8;
  const arc = nearGlow ? layout.glowArc + layout.sigma * 0.5 * Math.tan(Math.PI * (random() - 0.5)) : -1;
  return arc < -SPAWN_MARGIN || arc > layout.span ? random() * layout.span : arc;
}

function filamentShape(near: number, layout: HorizonLayout, tones: HorizonTones, random: Random) {
  return {
    travel: between(random, 180, 460),
    lane: between(random, -5, 5 + 18 * near) * layout.unit,
    base: between(random, 30, 70),
    size: between(random, 0.7, 1.8),
    alpha: between(random, 0.3, 0.9) * (0.4 + 0.6 * near),
    length: between(random, 50, 170) * (0.5 + near),
    palette: tones.near,
  };
}

function looseShape(near: number, layout: HorizonLayout, tones: HorizonTones, random: Random) {
  return {
    travel: between(random, 70, 240),
    lane: (16 + Math.pow(random(), 1.7) * (26 + 120 * near)) * layout.reach,
    base: between(random, 24, 60),
    size: between(random, 0.6, 1.8) * (0.85 + 0.5 * near),
    alpha: between(random, 0.3, 0.9) * (0.5 + 0.5 * near),
    length: 0,
    palette: random() < 0.25 + 0.7 * near ? tones.near : tones.far,
  };
}

export function spawnParticle(
  filament: boolean,
  scattered: boolean,
  layout: HorizonLayout,
  tones: HorizonTones,
  random: Random,
): Particle {
  const arc = spawnArc(layout, random);
  const near = pull(arc, layout);
  const { palette, ...shape } = filament
    ? filamentShape(near, layout, tones, random)
    : looseShape(near, layout, tones, random);
  const done = scattered ? random() * shape.travel : 0;
  return { filament, ...shape, done, arc: arc - shape.travel / 2 + done, tone: pick(random, palette) };
}

export function seedParticles(layout: HorizonLayout, tones: HorizonTones, random: Random): Particle[] {
  const { filaments, loose } = particleCounts(layout.width);
  return Array.from({ length: filaments + loose }, (_, index) =>
    spawnParticle(index < filaments, true, layout, tones, random),
  );
}

export function particleSpeed(particle: Particle, layout: HorizonLayout): number {
  return particle.base * (1 + 5.5 * pull(particle.arc, layout));
}

function strokeStreak(ctx: CanvasRenderingContext2D, layout: HorizonLayout, lane: number, from: number, to: number): void {
  const steps = streakSteps(layout, from, to);
  ctx.beginPath();
  for (let step = 0; step <= steps; step++) {
    const { x, y } = arcPoint(layout, lane, from + ((to - from) * step) / steps);
    if (step === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawParticle(ctx: CanvasRenderingContext2D, particle: Particle, speed: number, layout: HorizonLayout): void {
  const fade = Math.sin((Math.PI * particle.done) / particle.travel);
  const length = particle.length || 5 + speed * 0.11;
  const head = layout.start + particle.arc / layout.radius;
  const glow = particle.alpha * fade;
  ctx.strokeStyle = rgba(particle.tone, glow * 0.4);
  ctx.lineWidth = particle.size * 0.75;
  strokeStreak(ctx, layout, particle.lane, head - length / layout.radius, head);
  ctx.strokeStyle = rgba(particle.tone, glow);
  ctx.lineWidth = particle.size;
  strokeStreak(ctx, layout, particle.lane, head - (length * 0.38) / layout.radius, head);
}

export function drawBeams(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  seconds: number,
  layout: HorizonLayout,
  tones: HorizonTones,
  random: Random,
): void {
  ctx.clearRect(0, 0, layout.width, layout.height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let index = 0; index < particles.length; index++) {
    const particle = particles[index];
    const speed = particleSpeed(particle, layout);
    particle.arc += speed * seconds;
    particle.done += speed * seconds;
    if (particle.done >= particle.travel) {
      particles[index] = spawnParticle(particle.filament, false, layout, tones, random);
      continue;
    }
    drawParticle(ctx, particle, speed, layout);
  }
}
