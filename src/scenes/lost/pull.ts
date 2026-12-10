import { clamp } from '../canvas';

export const DEVOURED_AT = 75;
export const WARNINGS_AT = [4, 24, 45, 61] as const;

const GROWTH_STARTS = 6;
const GROWTH_CURVE = 4;
const COVER_MARGIN = 1.15;
const FIRST_CAPTURE = 20;
const LAST_OF_THE_REST = 60;
const FINAL_CAPTURE = 66;
const CAPTURE_LASTS = 6;
const TUG_BEFORE = 15;
const LEAN = 0.1;
const TREMBLE_PIXELS = 3;
const TREMBLE_RATE = 23;
const SPIRAL_TURNS = 1.6;
const NIGHT_FALLS_FROM = 55;
const NIGHT_FALLS_BY = 71;

export interface Offset {
  x: number;
  y: number;
}

export interface PullPose {
  x: number;
  y: number;
  rotate: number;
  stretch: number;
  squash: number;
  opacity: number;
}

export function coverGrowth(holeRadius: number, corners: readonly Offset[]): number {
  const farthest = Math.max(...corners.map(({ x, y }) => Math.hypot(x, y)));
  return Math.max(1, (farthest / holeRadius) * COVER_MARGIN);
}

export function holeGrowth(seconds: number, cover: number): number {
  const along = clamp((seconds - GROWTH_STARTS) / (DEVOURED_AT - GROWTH_STARTS), 0, 1);
  return 1 + (cover - 1) * along ** GROWTH_CURVE;
}

export function streaksFor(count: number, growth: number, floor: number): number {
  return Math.min(count, Math.max(floor, Math.round(count / growth)));
}

export function nightfall(seconds: number): number {
  return clamp((seconds - NIGHT_FALLS_FROM) / (NIGHT_FALLS_BY - NIGHT_FALLS_FROM), 0, 1) ** 2;
}

export function warningStage(seconds: number): number {
  return WARNINGS_AT.filter((at) => seconds >= at).length - 1;
}

export function devoured(seconds: number): boolean {
  return seconds >= DEVOURED_AT;
}

export function captureTimes(distances: readonly number[], last: readonly boolean[]): number[] {
  const order = distances
    .map((distance, index) => ({ distance, index }))
    .filter(({ index }) => !last[index])
    .sort((a, b) => a.distance - b.distance);
  const times = distances.map(() => FINAL_CAPTURE);
  const span = LAST_OF_THE_REST - FIRST_CAPTURE;
  order.forEach(({ index }, rank) => {
    times[index] = FIRST_CAPTURE + (span * rank) / Math.max(1, order.length - 1);
  });
  return times;
}

export function captureProgress(seconds: number, capturedAt: number): number {
  return clamp((seconds - capturedAt) / CAPTURE_LASTS, 0, 1);
}

export function tug(seconds: number, capturedAt: number): number {
  return clamp(1 - (capturedAt - seconds) / TUG_BEFORE, 0, 1) ** 2;
}

export function pullPose(offset: Offset, seconds: number, capturedAt: number, phase: number): PullPose {
  const grip = tug(seconds, capturedAt);
  const progress = captureProgress(seconds, capturedAt);
  const distance = Math.hypot(offset.x, offset.y) * (1 - LEAN * grip);
  const radius = distance * (1 - progress) ** 1.6;
  const angle = Math.atan2(offset.y, offset.x) + SPIRAL_TURNS * Math.PI * progress ** 2;
  const tremble = TREMBLE_PIXELS * grip * (1 - progress);
  const squash = (1 - progress) ** 1.2;
  return {
    x: radius * Math.cos(angle) + tremble * Math.sin(seconds * TREMBLE_RATE + phase),
    y: radius * Math.sin(angle) + tremble * Math.cos(seconds * TREMBLE_RATE * 1.3 + phase),
    rotate: SPIRAL_TURNS * Math.PI * progress ** 2 + 0.04 * grip * Math.sin(seconds * 7 + phase),
    stretch: squash * (1 + 1.8 * Math.sin(Math.PI * progress)),
    squash: squash * squash,
    opacity: 1 - progress ** 3,
  };
}
