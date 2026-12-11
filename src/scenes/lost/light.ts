import { CRITICAL_IMPACT, impactParameter, lapse } from './spacetime';

export const FULL_SWEEP = Math.PI * 2;

const LONGEST_SWEEP = Math.PI * 3.2;
const SWEEP_STEPS = 672;
const RAYS_INSIDE_SHADOW = 72;
const FINEST_OFFSET = 1e-6;
const OFFSET_GROWTH = 1.12;
const WIDEST_STEP = 0.3;
const WIDEST_IMPACT = 64;
const DEEPEST = 2;
const PAGE_STEPS = 96;
const PAGE_REACH = Math.PI;
const NEVER = 1e-12;

export interface LightAtlas {
  impacts: Float64Array;
  inverseRadius: Float64Array;
  turning: Float64Array;
  columns: number;
  sweepStep: number;
}

export interface LightFan {
  atlas: LightAtlas;
  cameraRadius: number;
  cameraColumn: Float64Array;
  cotangents: Float64Array;
  rays: number;
}

export interface SpacePoint {
  radius: number;
  sweep: number;
}

export interface Sighting {
  tangent: number;
  impact: number;
  outward: boolean;
}

function pull(inverse: number): number {
  return -inverse + 3 * inverse * inverse;
}

export function advanceLight(inverse: number, slope: number, step: number): [number, number] {
  const first = pull(inverse);
  const second = pull(inverse + (step / 2) * slope + (step * step * first) / 8);
  const third = pull(inverse + step * slope + (step * step * second) / 2);
  return [inverse + step * slope + (step * step * (first + 2 * second)) / 6, slope + (step * (first + 4 * second + third)) / 6];
}

function offsetsUpTo(reach: number): number[] {
  const list: number[] = [];
  for (let offset = FINEST_OFFSET; offset < reach; offset += Math.min(WIDEST_STEP, offset * (OFFSET_GROWTH - 1))) {
    list.push(offset);
  }
  return list;
}

export function atlasImpacts(): Float64Array {
  const even = Array.from({ length: RAYS_INSIDE_SHADOW }, (_, index) => (CRITICAL_IMPACT * (index + 1)) / (RAYS_INSIDE_SHADOW + 1));
  const inside = offsetsUpTo(CRITICAL_IMPACT / RAYS_INSIDE_SHADOW).map((offset) => CRITICAL_IMPACT - offset);
  const outside = offsetsUpTo(WIDEST_IMPACT - CRITICAL_IMPACT).map((offset) => CRITICAL_IMPACT + offset);
  return Float64Array.from([...even, ...inside.reverse(), ...outside]);
}

function traceRay(atlas: LightAtlas, ray: number): void {
  const start = ray * atlas.columns;
  let inverse = 0;
  let slope = 1 / atlas.impacts[ray];
  let turned = Infinity;
  for (let column = 1; column < atlas.columns; column++) {
    const rising = slope > 0;
    if (inverse >= DEEPEST) inverse = DEEPEST;
    else if (inverse < 0) inverse += slope * atlas.sweepStep;
    else [inverse, slope] = advanceLight(inverse, slope, atlas.sweepStep);
    if (rising && slope <= 0 && turned === Infinity) turned = column;
    atlas.inverseRadius[start + column] = Math.min(inverse, DEEPEST);
  }
  atlas.turning[ray] = turned;
}

export function buildLightAtlas(): LightAtlas {
  const impacts = atlasImpacts();
  const columns = SWEEP_STEPS + 1;
  const atlas: LightAtlas = {
    impacts,
    inverseRadius: new Float64Array(impacts.length * columns),
    turning: new Float64Array(impacts.length),
    columns,
    sweepStep: LONGEST_SWEEP / SWEEP_STEPS,
  };
  for (let ray = 0; ray < impacts.length; ray++) traceRay(atlas, ray);
  return atlas;
}

function columnAtCamera(atlas: LightAtlas, ray: number, wanted: number): number {
  const start = ray * atlas.columns;
  let low = 0;
  let high = Math.min(atlas.turning[ray], atlas.columns - 1);
  if (atlas.inverseRadius[start + high] < wanted) return NaN;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (atlas.inverseRadius[start + middle] < wanted) low = middle;
    else high = middle;
  }
  const before = atlas.inverseRadius[start + low];
  const after = atlas.inverseRadius[start + high];
  return low + (wanted - before) / Math.max(after - before, NEVER);
}

export function aimLightFan(atlas: LightAtlas, cameraRadius: number): LightFan {
  const cameraColumn = new Float64Array(atlas.impacts.length);
  const cotangents = new Float64Array(atlas.impacts.length);
  const reach = cameraRadius / lapse(cameraRadius);
  let rays = 0;
  for (let ray = 0; ray < atlas.impacts.length; ray++) {
    const sine = atlas.impacts[ray] / reach;
    const column = sine < 1 ? columnAtCamera(atlas, ray, 1 / cameraRadius) : NaN;
    if (Number.isNaN(column)) break;
    cameraColumn[ray] = column;
    cotangents[ray] = Math.sqrt(1 - sine * sine) / sine;
    rays = ray + 1;
  }
  return { atlas, cameraRadius, cameraColumn, cotangents, rays };
}

function inverseAlong(fan: LightFan, ray: number, sweep: number): number {
  const { atlas } = fan;
  const position = Math.min(fan.cameraColumn[ray] + sweep / atlas.sweepStep, atlas.columns - 1.001);
  const column = Math.floor(position);
  const at = ray * atlas.columns + column;
  return atlas.inverseRadius[at] + (atlas.inverseRadius[at + 1] - atlas.inverseRadius[at]) * (position - column);
}

function straightCotangent(cameraRadius: number, inverse: number, sweep: number): number {
  return (cameraRadius * inverse - Math.cos(sweep)) / Math.max(Math.sin(sweep), NEVER);
}

function aim(cotangent: number, impact: number, outward: boolean, into: Sighting): Sighting {
  into.tangent = cotangent > 0 ? 1 / cotangent : Infinity;
  into.impact = impact;
  into.outward = outward;
  return into;
}

function straightSighting(fan: LightFan, inverse: number, sweep: number, into: Sighting): Sighting {
  const cotangent = straightCotangent(fan.cameraRadius, inverse, sweep);
  return aim(cotangent, impactParameter(fan.cameraRadius, Math.atan2(1, cotangent)), true, into);
}

function bracket(fan: LightFan, wanted: number, sweep: number): number {
  let low = 0;
  let high = fan.rays - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (inverseAlong(fan, middle, sweep) > wanted) low = middle;
    else high = middle;
  }
  return low;
}

export function sight(fan: LightFan, radius: number, sweep: number, into: Sighting = { tangent: 0, impact: 0, outward: true }): Sighting {
  const wanted = Math.min(1 / radius, DEEPEST);
  if (sweep < NEVER) {
    into.tangent = 0;
    into.impact = 0;
    into.outward = true;
    return into;
  }
  if (inverseAlong(fan, fan.rays - 1, sweep) >= wanted || inverseAlong(fan, 0, sweep) <= wanted) {
    return straightSighting(fan, wanted, sweep, into);
  }
  const { atlas } = fan;
  const low = bracket(fan, wanted, sweep);
  const inner = inverseAlong(fan, low, sweep);
  const outer = inverseAlong(fan, low + 1, sweep);
  const between = (inner - wanted) / Math.max(inner - outer, NEVER);
  const nearest = between < 0.5 ? low : low + 1;
  return aim(
    fan.cotangents[low] + (fan.cotangents[low + 1] - fan.cotangents[low]) * between,
    atlas.impacts[low] + (atlas.impacts[low + 1] - atlas.impacts[low]) * between,
    fan.cameraColumn[nearest] + sweep / atlas.sweepStep <= atlas.turning[nearest],
    into,
  );
}

export function launchSlope(cameraRadius: number, viewAngle: number): number {
  return lapse(cameraRadius) / (cameraRadius * Math.tan(viewAngle));
}

export function pointOnPage(cameraRadius: number, viewAngle: number, shell: number): SpacePoint {
  if (viewAngle < NEVER) return { radius: shell, sweep: 0 };
  const step = PAGE_REACH / PAGE_STEPS;
  const ahead = (inverse: number, sweep: number): number => Math.min(Math.cos(sweep) / inverse, 1 / inverse - shell);
  let inverse = 1 / cameraRadius;
  let slope = launchSlope(cameraRadius, viewAngle);
  let sweep = 0;
  for (let index = 0; index < PAGE_STEPS; index++) {
    const [nextInverse, nextSlope] = advanceLight(inverse, slope, step);
    const before = ahead(inverse, sweep);
    const after = nextInverse > 0 ? ahead(nextInverse, sweep + step) : before;
    if (after <= 0) {
      const share = before / (before - after);
      return { radius: 1 / (inverse + (nextInverse - inverse) * share), sweep: sweep + step * share };
    }
    inverse = nextInverse;
    slope = nextSlope;
    sweep += step;
  }
  return { radius: 1 / inverse, sweep };
}
