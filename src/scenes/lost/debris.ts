import { FULL_SWEEP, pointOnPage, sight, type LightFan, type Sighting } from './light';
import { ENERGY, FALL_STRIDE, MOMENTUM, PHASE, RADIUS, SPEED, advanceFalls, frozen, orbitFromRest, redshift, restEnergy, type Emission } from './orbit';

const MOST_VERTICES = 700;
const FEWEST_CELLS = 2;
const FRAME_STRIDE = 8;
const CLOCK_EASES_IN = 1.4;
const MIRROR_FROM = 0.45;
const WIDEST_SPAN = Math.cos(0.7);
const QUARTER_TURN = Math.PI / 2;
const DARK = 0.03;
const HIDDEN = -1;
const WIDEST_VIEW = 6;
const OLDEST = 30;
const SMALLEST_BATCH = 4096;
const PAGE_SHELL = 6;
const NEAREST_SHELL = 0.5;
const GOLDEN_SHARE = 0.6180339887;
const MILDEST_EAGERNESS = 0.93;
const EAGERNESS_SPREAD = 0.055;
const SHALLOWEST_TILT = 0.2;
const TILT_SPREAD = 0.4;

export interface Plate {
  centreX: number;
  centreY: number;
  acrossX: number;
  acrossY: number;
  downX: number;
  downY: number;
  u: number;
  v: number;
  uSpan: number;
  vSpan: number;
}

export interface Launch {
  cameraRadius: number;
  focal: number;
  shell: number;
  eagerness: number;
  tilt: number;
  grain: number;
}

export interface Shard {
  columns: number;
  rows: number;
  count: number;
  falls: Float64Array;
  frames: Float32Array;
  texels: Float32Array;
  seen: Float32Array;
  age: number;
  gauge: number;
}

export interface Batch {
  spots: Float32Array;
  texels: Float32Array;
  shifts: Float32Array;
  indices: Uint32Array;
  vertices: number;
  corners: number;
}

export interface Grid {
  columns: number;
  rows: number;
}

export function gridFor(width: number, height: number, grain: number): Grid {
  const cell = Math.max(grain, Math.sqrt((width * height) / MOST_VERTICES));
  return {
    columns: Math.max(FEWEST_CELLS, Math.round(width / cell)),
    rows: Math.max(FEWEST_CELLS, Math.round(height / cell)),
  };
}

interface Seat {
  radius: number;
  frame: number[];
}

function seat(x: number, y: number, launch: Launch): Seat {
  const reach = Math.hypot(x, y);
  const point = pointOnPage(launch.cameraRadius, Math.atan(reach / launch.focal), launch.shell);
  const alongX = reach > 0 ? x / reach : 1;
  const alongY = reach > 0 ? -y / reach : 0;
  const sine = Math.sin(point.sweep);
  const cosine = Math.cos(point.sweep);
  const swirl = Math.cos(launch.tilt);
  const dive = Math.sin(launch.tilt);
  const outward = [sine * alongX, sine * alongY, cosine];
  const onward = [-alongY * swirl + cosine * alongX * dive, alongX * swirl + cosine * alongY * dive, -sine * dive];
  return {
    radius: point.radius,
    frame: [
      ...outward,
      ...onward,
      outward[1] * onward[2] - outward[2] * onward[1],
      outward[2] * onward[0] - outward[0] * onward[2],
    ],
  };
}

export function cutShard(plate: Plate, launch: Launch): Shard {
  const { columns, rows } = gridFor(Math.hypot(plate.acrossX, plate.acrossY), Math.hypot(plate.downX, plate.downY), launch.grain);
  const count = (columns + 1) * (rows + 1);
  const shard: Shard = {
    columns,
    rows,
    count,
    falls: new Float64Array(count * FALL_STRIDE),
    frames: new Float32Array(count * FRAME_STRIDE),
    texels: new Float32Array(count * 2),
    seen: new Float32Array(count * 3),
    age: 0,
    gauge: 0,
  };
  const seats = Array.from({ length: count }, (_, index) => {
    const across = (index % (columns + 1)) / columns;
    const down = Math.floor(index / (columns + 1)) / rows;
    const x = plate.centreX + (across - 0.5) * plate.acrossX + (down - 0.5) * plate.downX;
    const y = plate.centreY + (across - 0.5) * plate.acrossY + (down - 0.5) * plate.downY;
    shard.texels.set([plate.u + across * plate.uSpan, plate.v + down * plate.vSpan], index * 2);
    return seat(x, y, launch);
  });
  const innermost = Math.min(...seats.map(({ radius }) => radius));
  const { momentum } = orbitFromRest(innermost, launch.eagerness);
  seats.forEach((placed, index) => {
    shard.falls.set([placed.radius, 0, 0, restEnergy(placed.radius, momentum), momentum], index * FALL_STRIDE);
    shard.frames.set(placed.frame, index * FRAME_STRIDE);
  });
  return shard;
}

export function launchFor(serial: number, cameraRadius: number, focal: number, grain: number): Launch {
  return {
    cameraRadius,
    focal,
    shell: Math.min(PAGE_SHELL, cameraRadius * NEAREST_SHELL),
    eagerness: MILDEST_EAGERNESS + EAGERNESS_SPREAD * ((serial * GOLDEN_SHARE) % 1),
    tilt: SHALLOWEST_TILT + TILT_SPREAD * ((serial * GOLDEN_SHARE * GOLDEN_SHARE) % 1),
    grain,
  };
}

export function clockRate(age: number): number {
  const along = Math.min(1, Math.max(0, age / CLOCK_EASES_IN));
  return along * along * (3 - 2 * along);
}

export function advanceShard(shard: Shard, seconds: number, rate: number): void {
  shard.age += seconds;
  advanceFalls(shard.falls, seconds * rate * clockRate(shard.age));
}

export function createBatch(): Batch {
  return {
    spots: new Float32Array(SMALLEST_BATCH * 2),
    texels: new Float32Array(SMALLEST_BATCH * 2),
    shifts: new Float32Array(SMALLEST_BATCH),
    indices: new Uint32Array(SMALLEST_BATCH * 6),
    vertices: 0,
    corners: 0,
  };
}

export function emptyBatch(batch: Batch): void {
  batch.vertices = 0;
  batch.corners = 0;
}

function grown<T extends Float32Array | Uint32Array>(buffer: T, needed: number): T {
  if (buffer.length >= needed) return buffer;
  const larger = new (buffer.constructor as { new (length: number): T })(Math.max(needed, buffer.length * 2));
  larger.set(buffer);
  return larger;
}

function makeRoom(batch: Batch, shard: Shard): void {
  const vertices = batch.vertices + shard.count * 2;
  batch.spots = grown(batch.spots, vertices * 2);
  batch.texels = grown(batch.texels, vertices * 2);
  batch.shifts = grown(batch.shifts, vertices);
  batch.indices = grown(batch.indices, batch.corners + shard.columns * shard.rows * 12);
}

const sighting: Sighting = { tangent: 0, impact: 0, outward: true };

interface Glimpse extends Emission {
  sweep: number;
  alongX: number;
  alongY: number;
}

const view: Glimpse = { radius: 0, speed: 0, energy: 0, momentum: 0, impact: 0, outward: true, alignment: 0, sweep: 0, alongX: 0, alongY: 0 };

function glimpse(shard: Shard, index: number): void {
  const fall = index * FALL_STRIDE;
  const frame = index * FRAME_STRIDE;
  const { falls, frames } = shard;
  const cosine = Math.cos(falls[fall + PHASE]);
  const sine = Math.sin(falls[fall + PHASE]);
  const x = cosine * frames[frame] + sine * frames[frame + 3];
  const y = cosine * frames[frame + 1] + sine * frames[frame + 4];
  const z = cosine * frames[frame + 2] + sine * frames[frame + 5];
  const reach = Math.sqrt(x * x + y * y);
  view.radius = falls[fall + RADIUS];
  view.speed = falls[fall + SPEED];
  view.energy = falls[fall + ENERGY];
  view.momentum = falls[fall + MOMENTUM];
  view.sweep = Math.atan2(reach, z);
  view.alongX = reach > 0 ? x / reach : 1;
  view.alongY = reach > 0 ? y / reach : 0;
  view.alignment = view.alongY * frames[frame + 6] - view.alongX * frames[frame + 7];
}

function settle(batch: Batch, at: number, side: number, focal: number, fan: LightFan, alignment: number): number {
  if (!(sighting.tangent < WIDEST_VIEW)) {
    batch.shifts[at] = HIDDEN;
    return 0;
  }
  const reach = side * focal * sighting.tangent;
  batch.spots[at * 2] = view.alongX * reach;
  batch.spots[at * 2 + 1] = -view.alongY * reach;
  if (frozen(view.radius)) {
    batch.shifts[at] = 0;
    return 0;
  }
  view.impact = sighting.impact;
  view.outward = sighting.outward;
  view.alignment = side * alignment;
  batch.shifts[at] = redshift(view, fan.cameraRadius);
  return batch.shifts[at];
}

function projectVertices(batch: Batch, shard: Shard, fan: LightFan, focal: number): number {
  const base = batch.vertices;
  const emerging = clockRate(shard.age);
  const { seen } = shard;
  let brightest = 0;
  for (let index = 0; index < shard.count; index++) {
    glimpse(shard, index);
    const alignment = view.alignment;
    const twin = base + shard.count + index;
    seen[index * 3] = view.alongX;
    seen[index * 3 + 1] = view.alongY;
    seen[index * 3 + 2] = view.sweep;
    sight(fan, view.radius, view.sweep, sighting);
    brightest = Math.max(brightest, settle(batch, base + index, 1, focal, fan, alignment));
    if (view.sweep > MIRROR_FROM) {
      sight(fan, view.radius, FULL_SWEEP - view.sweep, sighting);
      batch.shifts[twin] = settle(batch, twin, -1, focal, fan, alignment) * emerging;
    } else {
      batch.shifts[twin] = HIDDEN;
    }
  }
  batch.texels.set(shard.texels, base * 2);
  batch.texels.set(shard.texels, (base + shard.count) * 2);
  return brightest;
}

function gaugeShifts(batch: Batch, shard: Shard, brightest: number): number {
  if (shard.gauge === 0) shard.gauge = brightest;
  if (shard.gauge === 0) return 0;
  const end = batch.vertices + shard.count * 2;
  for (let index = batch.vertices; index < end; index++) batch.shifts[index] /= shard.gauge;
  return brightest / shard.gauge;
}

function spansTooWide(seen: Float32Array, a: number, b: number): boolean {
  return seen[a * 3] * seen[b * 3] + seen[a * 3 + 1] * seen[b * 3 + 1] < WIDEST_SPAN;
}

export function torn(seen: Float32Array, a: number, b: number, c: number): boolean {
  return spansTooWide(seen, a, b) || spansTooWide(seen, b, c) || spansTooWide(seen, a, c);
}

function shown(shifts: Float32Array, a: number, b: number, c: number): boolean {
  const first = shifts[a];
  const second = shifts[b];
  const third = shifts[c];
  return first >= 0 && second >= 0 && third >= 0 && (first > DARK || second > DARK || third > DARK);
}

function keepTriangle(batch: Batch, a: number, b: number, c: number): void {
  if (!shown(batch.shifts, a, b, c)) return;
  batch.indices[batch.corners] = a;
  batch.indices[batch.corners + 1] = b;
  batch.indices[batch.corners + 2] = c;
  batch.corners += 3;
}

function addTriangle(batch: Batch, shard: Shard, base: number, a: number, b: number, c: number): void {
  const { seen } = shard;
  const wide = torn(seen, a, b, c);
  const deepest = Math.max(seen[a * 3 + 2], seen[b * 3 + 2], seen[c * 3 + 2]);
  const twin = base + shard.count;
  if (!(wide && deepest > QUARTER_TURN)) keepTriangle(batch, base + a, base + b, base + c);
  if (!wide) keepTriangle(batch, twin + a, twin + b, twin + c);
}

export function appendShard(batch: Batch, shard: Shard, fan: LightFan, focal: number): boolean {
  makeRoom(batch, shard);
  const base = batch.vertices;
  const brightest = gaugeShifts(batch, shard, projectVertices(batch, shard, fan, focal));
  const stride = shard.columns + 1;
  for (let row = 0; row < shard.rows; row++) {
    for (let column = 0; column < shard.columns; column++) {
      const corner = row * stride + column;
      addTriangle(batch, shard, base, corner, corner + 1, corner + stride);
      addTriangle(batch, shard, base, corner + 1, corner + stride + 1, corner + stride);
    }
  }
  batch.vertices += shard.count * 2;
  return brightest > DARK && shard.age < OLDEST;
}
