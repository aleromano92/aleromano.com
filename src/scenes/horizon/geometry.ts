import { clamp } from '../canvas';

export interface HorizonInput {
  width: number;
  height: number;
  bandHeight: number;
  rem: number;
  glowX: number;
}

export interface HorizonLayout {
  width: number;
  height: number;
  top: number;
  radius: number;
  cx: number;
  cy: number;
  start: number;
  span: number;
  glowX: number;
  glowAngle: number;
  glowArc: number;
  sigma: number;
  glowSigma: number;
  reach: number;
  unit: number;
}

const OVERSHOOT = 80;
const STREAK_STEP = 48;

export function horizonLayout({ width, height, bandHeight, rem, glowX }: HorizonInput): HorizonLayout {
  const radius = Math.max(1.6 * width, 100 * rem);
  const cx = 0.46 * width;
  const cy = height - 2.25 * rem - radius;
  const start = Math.asin(Math.max(-1, (-OVERSHOOT - cx) / radius));
  const span = radius * (Math.asin(Math.min(1, (width + OVERSHOOT - cx) / radius)) - start);
  const glowAngle = Math.asin(clamp((glowX - cx) / radius, -1, 1));
  return {
    width,
    height,
    top: height - bandHeight,
    radius,
    cx,
    cy,
    start,
    span,
    glowX,
    glowAngle,
    glowArc: radius * (glowAngle - start),
    sigma: clamp(width * 0.17, 110, 340),
    glowSigma: clamp(width * 0.3, 200, 640),
    reach: clamp(width / 1100, 0.5, 1),
    unit: clamp(width / 1280, 0.62, 1.2),
  };
}

export function endAngle(layout: HorizonLayout): number {
  return layout.start + layout.span / layout.radius;
}

export function pull(arc: number, layout: HorizonLayout): number {
  const distance = (arc - layout.glowArc) / layout.sigma;
  return 1 / (1 + distance * distance);
}

export function arcPoint(layout: HorizonLayout, lane: number, theta: number): { x: number; y: number } {
  const radius = layout.radius - lane;
  return {
    x: layout.cx + radius * Math.sin(theta),
    y: layout.cy + radius * Math.cos(theta) - layout.top,
  };
}

export function streakSteps(layout: HorizonLayout, from: number, to: number): number {
  return Math.max(1, Math.ceil(((to - from) * layout.radius) / STREAK_STEP));
}

export function particleCounts(width: number): { filaments: number; loose: number } {
  return {
    filaments: Math.round(clamp(width * 0.07, 34, 100)),
    loose: Math.round(clamp(width * 0.15, 60, 230)),
  };
}

export function starCount(width: number, height: number): number {
  return Math.round((width * height) / 9000);
}
