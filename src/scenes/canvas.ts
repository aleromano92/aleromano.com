export type Random = () => number;

const MAX_DEVICE_RATIO = 2;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function between(random: Random, min: number, max: number): number {
  return min + random() * (max - min);
}

export function pick<T>(random: Random, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)];
}

export function canvasScale(width: number, height: number, pixelBudget: number, deviceRatio: number): number {
  return Math.min(deviceRatio || 1, MAX_DEVICE_RATIO, Math.sqrt(pixelBudget / Math.max(1, width * height)));
}

export function rgba(tone: string, alpha: number): string {
  return `rgba(${tone},${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function fitCanvas(canvas: HTMLCanvasElement, width: number, height: number, pixelBudget: number): number {
  const scale = canvasScale(width, height, pixelBudget, window.devicePixelRatio);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')?.setTransform(scale, 0, 0, scale, 0, 0);
  return scale;
}

export function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export interface LoadGuard {
  load: number;
  count: number;
}

const CALM_FRAME = 0.016;
const SLOW_FRAME = 0.024;
const KEEP_SHARE = 0.8;

export function shedLoad(guard: LoadGuard, frameSeconds: number, floor: number): LoadGuard {
  const load = guard.load * 0.95 + frameSeconds * 0.05;
  if (load > SLOW_FRAME && guard.count > floor) {
    return { load: CALM_FRAME, count: Math.round(guard.count * KEEP_SHARE) };
  }
  return { load, count: guard.count };
}

export const CALM_LOAD = CALM_FRAME;

export interface PaintClock {
  requestAnimationFrame(callback: () => void): unknown;
  setTimeout(callback: () => void, delay: number): unknown;
}

export function afterFirstPaint(start: () => void, clock: PaintClock = window): void {
  clock.requestAnimationFrame(() => clock.setTimeout(start, 0));
}

export interface Settling {
  finished: Promise<unknown>;
}

export function afterIntro(intro: readonly Settling[], start: () => void, clock: PaintClock = window): Promise<void> {
  return Promise.allSettled(intro.map((animation) => animation.finished)).then(() => afterFirstPaint(start, clock));
}
