import { HORIZON, PHOTON_SPHERE, INNERMOST_STABLE_ORBIT, lapse } from './spacetime';

export const FALL_STRIDE = 5;
export const RADIUS = 0;
export const SPEED = 1;
export const PHASE = 2;
export const ENERGY = 3;
export const MOMENTUM = 4;

const LOWEST_WHIRL_ENERGY = 8 / 9;
const LOOSEST_CAPTURE = Math.sqrt(12);
const BISECTIONS = 40;
const SETTLING_ROUNDS = 6;
const LONGEST_STEP = 0.35;
const FROZEN = 0.02;

export interface Orbit {
  energy: number;
  momentum: number;
}

export function restEnergy(radius: number, momentum: number): number {
  return Math.sqrt((1 - HORIZON / radius) * (1 + (momentum * momentum) / (radius * radius)));
}

function whirlEnergy(radius: number): number {
  return (radius - HORIZON) ** 2 / (radius * (radius - PHOTON_SPHERE));
}

export function captureMomentum(energy: number): number {
  const squared = energy * energy;
  if (squared <= LOWEST_WHIRL_ENERGY) return LOOSEST_CAPTURE;
  let inner = PHOTON_SPHERE;
  let outer = INNERMOST_STABLE_ORBIT;
  for (let step = 0; step < BISECTIONS; step++) {
    const middle = (inner + outer) / 2;
    if (whirlEnergy(middle) > squared) inner = middle;
    else outer = middle;
  }
  const radius = (inner + outer) / 2;
  return radius / Math.sqrt(radius - PHOTON_SPHERE);
}

export function orbitFromRest(radius: number, eagerness: number): Orbit {
  let momentum = LOOSEST_CAPTURE * eagerness;
  for (let round = 0; round < SETTLING_ROUNDS; round++) {
    momentum = captureMomentum(restEnergy(radius, momentum)) * eagerness;
  }
  return { energy: restEnergy(radius, momentum), momentum };
}

const first = new Float64Array(3);
const second = new Float64Array(3);
const third = new Float64Array(3);
const fourth = new Float64Array(3);

function rates(radius: number, speed: number, energy: number, momentum: number, into: Float64Array): void {
  const clock = Math.max(0, 1 - HORIZON / radius) / energy;
  const squared = momentum * momentum;
  const cubed = radius * radius * radius;
  into[0] = clock * speed;
  into[1] = clock * (-1 / (radius * radius) + squared / cubed - (3 * squared) / (cubed * radius));
  into[2] = (clock * momentum) / (radius * radius);
}

function step(falls: Float64Array, at: number, time: number): void {
  const radius = falls[at + RADIUS];
  const speed = falls[at + SPEED];
  const energy = falls[at + ENERGY];
  const momentum = falls[at + MOMENTUM];
  rates(radius, speed, energy, momentum, first);
  rates(radius + (time / 2) * first[0], speed + (time / 2) * first[1], energy, momentum, second);
  rates(radius + (time / 2) * second[0], speed + (time / 2) * second[1], energy, momentum, third);
  rates(radius + time * third[0], speed + time * third[1], energy, momentum, fourth);
  falls[at + RADIUS] = Math.max(HORIZON, radius + (time / 6) * (first[0] + 2 * second[0] + 2 * third[0] + fourth[0]));
  falls[at + SPEED] = speed + (time / 6) * (first[1] + 2 * second[1] + 2 * third[1] + fourth[1]);
  falls[at + PHASE] += (time / 6) * (first[2] + 2 * second[2] + 2 * third[2] + fourth[2]);
}

export function advanceFalls(falls: Float64Array, time: number): void {
  const steps = Math.max(1, Math.ceil(time / LONGEST_STEP));
  for (let at = 0; at < falls.length; at += FALL_STRIDE) {
    for (let part = 0; part < steps; part++) step(falls, at, time / steps);
  }
}

export function frozen(radius: number): boolean {
  return radius - HORIZON < FROZEN;
}

export interface Emission {
  radius: number;
  speed: number;
  energy: number;
  momentum: number;
  impact: number;
  outward: boolean;
  alignment: number;
}

export function redshift(emission: Emission, cameraRadius: number): number {
  const { radius, impact } = emission;
  const well = 1 - HORIZON / radius;
  if (well <= 0) return 0;
  const radial = Math.sqrt(Math.max(0, 1 - (impact * impact * well) / (radius * radius))) * (emission.outward ? 1 : -1);
  const emitted =
    (emission.energy - radial * emission.speed) / well - (impact * emission.alignment * emission.momentum) / (radius * radius);
  return emitted > 0 ? 1 / (lapse(cameraRadius) * emitted) : 0;
}
