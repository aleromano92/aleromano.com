import { frontArc, streamline, type Point } from '../gargantua';

export interface Polyline {
  xy: number[];
  count: number;
  step: number;
  closed: boolean;
}

export interface FlowLine extends Polyline {
  u: number;
  direction: 1 | -1;
}

const STREAMLINES = 18;
const FRONT_ARCS = 7;
const SMALLEST_SEGMENT = 1e-6;

function runningLengths(points: readonly Point[], segments: number): number[] {
  const lengths = [0];
  for (let index = 0; index < segments; index++) {
    const [fromX, fromY] = points[index];
    const [toX, toY] = points[(index + 1) % points.length];
    lengths.push(lengths[index] + Math.hypot(toX - fromX, toY - fromY));
  }
  return lengths;
}

export function resample(points: readonly Point[], closed: boolean, count: number): Polyline {
  const segments = closed ? points.length : points.length - 1;
  const lengths = runningLengths(points, segments);
  const total = lengths[segments];
  const xy: number[] = [];
  let segment = 0;
  for (let index = 0; index < count; index++) {
    const distance = (total * index) / (closed ? count : count - 1);
    while (segment < segments - 1 && lengths[segment + 1] < distance) segment++;
    const [fromX, fromY] = points[segment];
    const [toX, toY] = points[(segment + 1) % points.length];
    const share = (distance - lengths[segment]) / Math.max(SMALLEST_SEGMENT, lengths[segment + 1] - lengths[segment]);
    xy.push(fromX + (toX - fromX) * share, fromY + (toY - fromY) * share);
  }
  return { xy, count, step: total / count, closed };
}

export function flowLines(toPixels: (point: Point) => Point): FlowLine[] {
  const around = Array.from({ length: STREAMLINES }, (_, index): FlowLine => {
    const u = 0.04 + (0.96 * index) / (STREAMLINES - 1);
    return { ...resample(streamline(u, 200).map(toPixels), true, Math.round(200 + 260 * u)), u, direction: -1 };
  });
  const across = Array.from({ length: FRONT_ARCS }, (_, index): FlowLine => {
    const u = 0.08 + (0.92 * index) / (FRONT_ARCS - 1);
    return { ...resample(frontArc(u, 70).map(toPixels), false, Math.round(90 + 200 * u)), u, direction: 1 };
  });
  return [...around, ...across];
}
