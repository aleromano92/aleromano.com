import { clamp } from '../canvas';

const SLOWEST_FRAME = 0.022;
const SMOOTH_FRAME = 1 / 60;
const WINDOW = 24;
const SETTLES_IN = 12;
const MOST_KEPT = 0.8;
const LEAST_KEPT = 0.5;
const OWN_SHARE = 0.5;

export interface Pace {
  total: number;
  frames: number;
  settling: number;
  budget: number;
}

export interface FrameTime {
  seconds: number;
  scripting: number;
}

export function calmPace(budget: number): Pace {
  return { total: 0, frames: 0, settling: SETTLES_IN, budget };
}

export function keepPace(pace: Pace, frame: FrameTime, floor: number): Pace {
  if (frame.seconds <= 0 || frame.scripting > frame.seconds * OWN_SHARE) return pace;
  if (pace.settling > 0) return { ...pace, settling: pace.settling - 1 };
  const total = pace.total + frame.seconds;
  const frames = pace.frames + 1;
  if (frames < WINDOW) return { ...pace, total, frames };
  const typical = total / frames;
  if (typical <= SLOWEST_FRAME || pace.budget <= floor) return { ...pace, total: 0, frames: 0 };
  const kept = clamp(SMOOTH_FRAME / typical, LEAST_KEPT, MOST_KEPT);
  return { total: 0, frames: 0, settling: SETTLES_IN, budget: Math.max(floor, Math.round(pace.budget * kept)) };
}
