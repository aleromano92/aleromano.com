export type Point = readonly [number, number];

export const DISC_Y = 0.1;
const NEAR_SIDE = 0.078;
const SEARCH_STEP = 0.02;
const BISECTIONS = 18;

export interface DiscShape {
  haloRadius: number;
  haloDrop: number;
  length: number;
  thickness: number;
  blend: number;
}

export function discShape(u: number): DiscShape {
  return {
    haloRadius: 1.09 + 0.6 * u ** 1.05,
    haloDrop: 0.02 + 0.24 * u,
    length: 1.45 + 2.2 * u ** 0.9,
    thickness: 0.025 + 0.085 * u,
    blend: 0.22 + 0.8 * u,
  };
}

function discDistance(shape: DiscShape, x: number, y: number): number {
  const reach = Math.abs(x);
  if (reach > shape.length) return Math.hypot(reach - shape.length, y - DISC_Y);
  const taper = 1 - (reach / shape.length) ** 2;
  return Math.abs(y - DISC_Y) - shape.thickness * taper ** 1.2;
}

function field(shape: DiscShape, x: number, y: number): number {
  const halo = Math.hypot(x, y + shape.haloDrop) - shape.haloRadius;
  const disc = discDistance(shape, x, y);
  const closeness = Math.max(shape.blend - Math.abs(halo - disc), 0) / shape.blend;
  return Math.min(halo, disc) - (closeness * closeness * shape.blend) / 4;
}

function edge(shape: DiscShape, angle: number): number {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const outside = (radius: number): boolean => field(shape, radius * cos, DISC_Y + radius * sin) > 0;
  let radius = shape.length + 0.5;
  while (radius > 0 && outside(radius)) radius -= SEARCH_STEP;
  let low = radius;
  let high = radius + SEARCH_STEP;
  for (let step = 0; step < BISECTIONS; step++) {
    const middle = (low + high) / 2;
    if (outside(middle)) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

function easedAngle(index: number, count: number): number {
  const turn = (index / count) * 4;
  const quadrant = Math.floor(turn);
  const within = turn - quadrant;
  const outward = quadrant % 2 === 0;
  const rising = outward ? within : 1 - within;
  const bent = 0.3 * rising + 0.7 * rising ** 3;
  return ((quadrant + (outward ? bent : 1 - bent)) * Math.PI) / 2;
}

export function streamline(u: number, count = 240): Point[] {
  const shape = discShape(u);
  return Array.from({ length: count }, (_, index) => {
    const angle = easedAngle(index, count);
    const radius = edge(shape, angle);
    return [radius * Math.cos(angle), DISC_Y + radius * Math.sin(angle)] as const;
  });
}

export function frontArc(u: number, count = 60): Point[] {
  const { length } = discShape(u);
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = Math.PI * (index / count);
    return [-length * Math.cos(angle), DISC_Y + NEAR_SIDE * length * Math.sin(angle)] as const;
  });
}
