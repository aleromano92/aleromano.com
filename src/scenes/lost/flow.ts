import { between, clamp, rgba, type Random } from '../canvas';
import type { FlowLine } from './lines';

export type FlowTones = readonly [string, string, string];

export interface FlowParticle {
  line: FlowLine;
  position: number;
  speed: number;
  length: number;
  life: number;
  age: number;
  width: number;
  alpha: number;
  tone: string;
}

const HOT_UNTIL = 0.3;
const MID_UNTIL = 0.65;
const HEAD_SHARE = 0.35;

export function flowCount(stageWidth: number): number {
  return Math.round(clamp(stageWidth * 0.5, 170, 440));
}

export function flowTone(u: number, tones: FlowTones): string {
  if (u < HOT_UNTIL) return tones[0];
  return u < MID_UNTIL ? tones[1] : tones[2];
}

export function spawnFlow(
  lines: readonly FlowLine[],
  scale: number,
  tones: FlowTones,
  random: Random,
  scattered: boolean,
): FlowParticle {
  const line = lines[Math.floor(random() ** 1.25 * lines.length)];
  const life = between(random, 1.2, 4.5);
  return {
    line,
    position: random() * line.count,
    speed: (scale * (0.55 + 1.9 * (1 - line.u) ** 1.4) * between(random, 0.7, 1.3)) / line.step,
    length: Math.round(between(random, 5, 22) * (0.6 + (1 - line.u))),
    life,
    age: scattered ? random() * life : 0,
    width: between(random, 0.6, 1.7),
    alpha: between(random, 0.25, 0.9),
    tone: flowTone(line.u, tones),
  };
}

export function flowExpired(particle: FlowParticle): boolean {
  if (particle.age >= particle.life) return true;
  return !particle.line.closed && (particle.position < 0 || particle.position > particle.line.count - 1);
}

export function flowGlow(particle: FlowParticle): number {
  return particle.alpha * Math.sin((Math.PI * particle.age) / particle.life);
}

export function trailOffsets(particle: FlowParticle, steps: number): number[] {
  const { line } = particle;
  const offsets: number[] = [];
  for (let step = 0; step <= steps; step++) {
    let index = particle.position - line.direction * step;
    if (line.closed) index = ((index % line.count) + line.count) % line.count;
    else if (index < 0 || index > line.count - 1) continue;
    offsets.push(Math.floor(index) * 2);
  }
  return offsets;
}

function strokeTrail(context: CanvasRenderingContext2D, particle: FlowParticle, steps: number): void {
  const { xy } = particle.line;
  context.beginPath();
  trailOffsets(particle, steps).forEach((offset, order) => {
    if (order === 0) context.moveTo(xy[offset], xy[offset + 1]);
    else context.lineTo(xy[offset], xy[offset + 1]);
  });
  context.stroke();
}

function clearFlow(context: CanvasRenderingContext2D): void {
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.restore();
}

export function drawFlow(
  context: CanvasRenderingContext2D,
  particles: FlowParticle[],
  seconds: number,
  respawn: () => FlowParticle,
): void {
  clearFlow(context);
  context.globalCompositeOperation = 'lighter';
  context.lineCap = 'round';
  context.lineJoin = 'round';
  particles.forEach((particle, index) => {
    particle.age += seconds;
    particle.position += particle.line.direction * particle.speed * seconds;
    if (flowExpired(particle)) {
      particles[index] = respawn();
      return;
    }
    const glow = flowGlow(particle);
    context.lineWidth = particle.width * 0.8;
    context.strokeStyle = rgba(particle.tone, glow * 0.4);
    strokeTrail(context, particle, particle.length);
    context.lineWidth = particle.width;
    context.strokeStyle = rgba(particle.tone, glow);
    strokeTrail(context, particle, Math.max(2, Math.round(particle.length * HEAD_SHARE)));
  });
}
