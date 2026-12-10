import { CALM_LOAD, shedLoad, type Random, type Sheet } from '../canvas';
import { drawBand } from './band';
import { drawBeams, seedParticles, type Particle } from './beams';
import type { HorizonLayout } from './geometry';
import type { HorizonTones } from './tones';

export type Pace = 'moving' | 'still' | 'held' | 'resting';

export interface PaceInput {
  visible: boolean;
  hidden: boolean;
  allowed: boolean;
  reduced: boolean;
}

export interface Blueprint {
  layout: HorizonLayout;
  tones: HorizonTones;
  band: Sheet;
  beams: Sheet;
}

export interface Canvases {
  band: OffscreenCanvas;
  beams: OffscreenCanvas;
}

export type Order =
  | ({ kind: 'canvases' } & Canvases)
  | { kind: 'build'; blueprint: Blueprint; pace: Pace }
  | { kind: 'pace'; pace: Pace };

export interface FrameClock {
  request(frame: (now: number) => void): number;
  cancel(handle: number): void;
  now(): number;
}

export interface FrameScope {
  requestAnimationFrame?: (frame: (now: number) => void) => number;
  cancelAnimationFrame?: (handle: number) => void;
  setTimeout(handler: () => void, delay: number): unknown;
  clearTimeout(handle: number): void;
  performance: { now(): number };
}

interface Easel {
  canvas: OffscreenCanvas;
  brush: OffscreenCanvasRenderingContext2D;
}

interface Easels {
  band: Easel;
  beams: Easel;
}

const MIN_PARTICLES = 90;
const LONGEST_FRAME = 0.05;
const TIMER_FRAME_MS = 16;
const DRAWN_ONCE = { willReadFrequently: true };

export function paceOf({ visible, hidden, allowed, reduced }: PaceInput): Pace {
  if (!visible || hidden) return 'resting';
  if (allowed) return 'moving';
  return reduced ? 'still' : 'held';
}

export function frameClock(scope: FrameScope): FrameClock {
  const now = (): number => scope.performance.now();
  const { requestAnimationFrame, cancelAnimationFrame } = scope;
  if (requestAnimationFrame && cancelAnimationFrame) {
    return {
      request: (frame) => requestAnimationFrame.call(scope, frame),
      cancel: (handle) => cancelAnimationFrame.call(scope, handle),
      now,
    };
  }
  return {
    request: (frame) => Number(scope.setTimeout(() => frame(now()), TIMER_FRAME_MS)),
    cancel: (handle) => scope.clearTimeout(handle),
    now,
  };
}

function easel(canvas: OffscreenCanvas, settings?: CanvasRenderingContext2DSettings): Easel | null {
  const brush = canvas.getContext('2d', settings);
  return brush ? { canvas, brush } : null;
}

function easels(canvases: Canvases): Easels | null {
  const band = easel(canvases.band, DRAWN_ONCE);
  const beams = easel(canvases.beams);
  return band && beams ? { band, beams } : null;
}

function fit({ canvas, brush }: Easel, sheet: Sheet): void {
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  brush.setTransform(sheet.scale, 0, 0, sheet.scale, 0, 0);
}

export function createPainter(clock: FrameClock, random: Random, announce: () => void): (order: Order) => void {
  let surface: Easels | null = null;
  let blueprint: Blueprint | null = null;
  let particles: Particle[] = [];
  let load = CALM_LOAD;
  let frameRequest = 0;
  let lastFrame = 0;
  let cleared = true;

  const paint = (on: Easels, plan: Blueprint, seconds: number): void =>
    drawBeams(on.beams.brush, particles, seconds, plan.layout, plan.tones, random);

  const keep = (pace: Pace): void => {
    clock.cancel(frameRequest);
    const on = surface;
    const plan = blueprint;
    if (!on || !plan || pace === 'resting') return;
    const frame = (now: number): void => {
      const seconds = Math.min(LONGEST_FRAME, (now - lastFrame) / 1000);
      lastFrame = now;
      const guard = shedLoad({ load, count: particles.length }, seconds, MIN_PARTICLES);
      load = guard.load;
      particles.length = guard.count;
      paint(on, plan, seconds);
      frameRequest = clock.request(frame);
    };
    if (pace === 'moving') {
      lastFrame = clock.now();
      frameRequest = clock.request(frame);
    } else if (pace === 'still' || cleared) {
      paint(on, plan, 0);
    }
    cleared = false;
  };

  const build = (plan: Blueprint, pace: Pace): void => {
    if (!surface) return;
    blueprint = plan;
    fit(surface.band, plan.band);
    fit(surface.beams, plan.beams);
    cleared = true;
    particles = seedParticles(plan.layout, plan.tones, random);
    drawBand(surface.band.brush, plan.layout, plan.tones, plan.band.scale, random);
    keep(pace);
    announce();
  };

  return (order) => {
    if (order.kind === 'canvases') surface = easels(order);
    else if (order.kind === 'build') build(order.blueprint, order.pace);
    else keep(order.pace);
  };
}
