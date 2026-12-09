import { clamp } from '../canvas';

const LONGEST_SPELLED = 30;
const FIRST_FALL_AFTER = 800;
const BETWEEN_FALLS = 70;
const FALL_LASTS = 2400;
const FULL_TURNS = 2.3;
const HORIZON = 0.55;

export interface FallStart {
  x: number;
  y: number;
  delay: number;
}

export interface FallPose {
  x: number;
  y: number;
  stretch: number;
  squash: number;
  opacity: number;
  burn: number;
}

export interface StretchedLetter {
  letterSpacing: string;
  opacity: string;
  burn: string;
}

export function spelledAddress(address: string): string {
  return address.length > LONGEST_SPELLED ? `${address.slice(0, LONGEST_SPELLED - 1)}…` : address;
}

export function stretchedLetter(index: number, length: number): StretchedLetter {
  const along = index / Math.max(1, length - 1);
  return {
    letterSpacing: `${(along ** 2.4 * 0.9).toFixed(3)}em`,
    opacity: (1 - 0.82 * along ** 1.6).toFixed(3),
    burn: (along ** 1.4).toFixed(3),
  };
}

export function fallDelay(index: number, total: number): number {
  return FIRST_FALL_AFTER + (total - 1 - index) * BETWEEN_FALLS;
}

export function fallProgress(elapsed: number, delay: number): number {
  return clamp((elapsed - delay) / FALL_LASTS, 0, 1);
}

export function fallPose(start: FallStart, progress: number, scale: number): FallPose {
  const horizon = HORIZON * scale;
  const radius = horizon + (Math.hypot(start.x, start.y) - horizon) * (1 - progress) ** 1.7;
  const angle = Math.atan2(start.y, start.x) + FULL_TURNS * Math.PI * progress ** 2.1;
  const x = radius * Math.cos(angle);
  const y = radius * Math.sin(angle) * (0.55 + 0.45 * (1 - progress));
  const squash = 1 - 0.75 * progress ** 1.4;
  return {
    x,
    y,
    stretch: (1 + 2.4 * progress * progress) * squash,
    squash: squash * squash,
    opacity: clamp((Math.hypot(x, y) - 0.95 * scale) / (0.7 * scale), 0, 1),
    burn: progress ** 1.3,
  };
}

export function fallTurn(progress: number): number {
  const turn = clamp(progress / 0.3, 0, 1);
  return turn * turn;
}
