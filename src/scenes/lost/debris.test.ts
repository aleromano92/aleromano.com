import { describe, expect, it } from 'vitest';
import { advanceShard, appendShard, clockRate, createBatch, cutShard, emptyBatch, gridFor, launchFor, torn, type Plate } from './debris';
import { aimLightFan, buildLightAtlas } from './light';
import { FALL_STRIDE, MOMENTUM, PHASE, RADIUS, SPEED } from './orbit';
import { shadowAngle } from './spacetime';

const FOCAL = 1000;
const CAMERA = 60;
const CLOCK = 26;
const fan = aimLightFan(buildLightAtlas(), CAMERA);
const launch = launchFor(0, CAMERA, FOCAL, 6);
const plate: Plate = { centreX: 300, centreY: -120, acrossX: 120, acrossY: 0, downX: 0, downY: 40, u: 0.1, v: 0.2, uSpan: 0.05, vSpan: 0.02 };

function radii(falls: Float64Array): number[] {
  return Array.from({ length: falls.length / FALL_STRIDE }, (_, index) => falls[index * FALL_STRIDE + RADIUS]);
}

describe('the mesh a piece is cut into', () => {
  it('has cells about as wide as the grain asks for', () => {
    expect(gridFor(120, 36, 6)).toEqual({ columns: 20, rows: 6 });
  });

  it('never has fewer than two cells a side', () => {
    expect(gridFor(4, 4, 6)).toEqual({ columns: 2, rows: 2 });
  });

  it('gets coarser for a large piece', () => {
    const { columns, rows } = gridFor(1400, 500, 6);

    expect((columns + 1) * (rows + 1)).toBeLessThan(800);
    expect(1400 / columns).toBeGreaterThan(6);
  });
});

describe('launching a piece', () => {
  it('gives each one its own path, always one that ends in the hole', () => {
    const launches = Array.from({ length: 20 }, (_, serial) => launchFor(serial, CAMERA, FOCAL, 6));

    expect(new Set(launches.map(({ eagerness }) => eagerness.toFixed(4))).size).toBe(20);
    expect(launches.every(({ eagerness }) => eagerness >= 0.93 && eagerness < 0.985)).toBe(true);
    expect(launches.every(({ tilt }) => tilt >= 0.2 && tilt < 0.6)).toBe(true);
  });

  it('keeps the page clear of the horizon however close the camera is', () => {
    expect(launchFor(0, CAMERA, FOCAL, 6).shell).toBe(6);
    expect(launchFor(0, 5, FOCAL, 6).shell).toBe(2.5);
  });
});

describe('a piece torn off the page', () => {
  it('starts at rest, every corner on its own orbit with the same swing', () => {
    const shard = cutShard(plate, launch);

    expect(shard.count).toBe((shard.columns + 1) * (shard.rows + 1));
    expect(shard.falls).toHaveLength(shard.count * FALL_STRIDE);
    for (let index = 0; index < shard.count; index++) {
      expect(shard.falls[index * FALL_STRIDE + SPEED]).toBe(0);
      expect(shard.falls[index * FALL_STRIDE + PHASE]).toBe(0);
      expect(shard.falls[index * FALL_STRIDE + MOMENTUM]).toBe(shard.falls[MOMENTUM]);
    }
  });

  it('carries its picture from corner to corner', () => {
    const shard = cutShard(plate, launch);

    expect([...shard.texels.subarray(0, 2)]).toEqual([Math.fround(0.1), Math.fround(0.2)]);
    expect(shard.texels[shard.count * 2 - 2]).toBeCloseTo(0.15, 6);
    expect(shard.texels[shard.count * 2 - 1]).toBeCloseTo(0.22, 6);
  });

  it('is first seen exactly where it sat on the page, as bright as it was', () => {
    const shard = cutShard(plate, launch);
    const batch = createBatch();
    const alive = appendShard(batch, shard, fan, FOCAL);
    const last = shard.count - 1;

    expect(alive).toBe(true);
    expect(Math.abs(batch.spots[0] - 240)).toBeLessThan(1);
    expect(Math.abs(batch.spots[1] + 140)).toBeLessThan(1);
    expect(Math.abs(batch.spots[last * 2] - 360)).toBeLessThan(1);
    expect(Math.abs(batch.spots[last * 2 + 1] + 100)).toBeLessThan(1);
    expect(Math.max(...batch.shifts.subarray(0, shard.count))).toBeCloseTo(1, 6);
    expect(Math.min(...batch.shifts.subarray(0, shard.count))).toBeGreaterThan(0.9);
    expect(batch.vertices).toBe(shard.count * 2);
    expect(batch.corners).toBe(shard.columns * shard.rows * 6);
  });

  it('gains a mirror image on the far side of the hole, hugging the shadow', () => {
    const shard = cutShard(plate, launch);
    const batch = createBatch();
    advanceShard(shard, 2, CLOCK);
    appendShard(batch, shard, fan, FOCAL);
    const twin = shard.count;
    const shadow = FOCAL * Math.tan(shadowAngle(CAMERA));
    const distance = Math.hypot(batch.spots[twin * 2], batch.spots[twin * 2 + 1]);

    expect(batch.spots[twin * 2] * batch.spots[0]).toBeLessThan(0);
    expect(batch.spots[twin * 2 + 1] * batch.spots[1]).toBeLessThan(0);
    expect(distance).toBeGreaterThan(shadow);
    expect(distance).toBeLessThan(shadow * 1.25);
    expect(batch.shifts[twin]).toBeGreaterThan(0);
    expect(batch.corners).toBeGreaterThan(shard.columns * shard.rows * 6);
  });

  it('keeps the mirror image dark at the instant it is torn off', () => {
    const shard = cutShard(plate, launch);
    const batch = createBatch();
    appendShard(batch, shard, fan, FOCAL);

    expect(batch.shifts[shard.count]).toBe(0);
  });

  it('is drawn out as it falls, the near edge racing ahead', () => {
    const shard = cutShard(plate, launch);
    const before = radii(shard.falls);
    for (let frame = 0; frame < 180; frame++) advanceShard(shard, 1 / 30, CLOCK);
    const after = radii(shard.falls);

    expect(after.every((radius, index) => radius < before[index])).toBe(true);
    expect(Math.max(...after) - Math.min(...after)).toBeGreaterThan(Math.max(...before) - Math.min(...before));
  });

  it('goes dark at the horizon and is then forgotten', () => {
    const shard = cutShard(plate, launch);
    const batch = createBatch();
    let alive = true;
    for (let frame = 0; frame < 900 && alive; frame++) {
      emptyBatch(batch);
      advanceShard(shard, 1 / 30, CLOCK);
      alive = appendShard(batch, shard, fan, FOCAL);
    }

    expect(alive).toBe(false);
    expect(shard.age).toBeLessThan(30);
    expect(batch.corners).toBe(0);
  });
});

describe('the clock of a piece', () => {
  it('starts slowly so the piece does not jump off the page', () => {
    expect(clockRate(0)).toBe(0);
    expect(clockRate(0.7)).toBeCloseTo(0.5, 12);
    expect(clockRate(1.4)).toBe(1);
    expect(clockRate(20)).toBe(1);
  });
});

describe('stitching the image of a piece', () => {
  it('drops a triangle whose corners are seen on opposite sides of the hole', () => {
    const seen = Float32Array.from([1, 0, 1, 0.98, 0.2, 1, -1, 0, 1]);

    expect(torn(seen, 0, 1, 1)).toBe(false);
    expect(torn(seen, 0, 1, 2)).toBe(true);
  });

  it('makes room for as many pieces as are falling', () => {
    const batch = createBatch();
    const room = batch.spots.length;
    const shards = Array.from({ length: 30 }, (_, serial) => cutShard(plate, launchFor(serial, CAMERA, FOCAL, 6)));
    shards.forEach((shard) => appendShard(batch, shard, fan, FOCAL));

    expect(batch.spots.length).toBeGreaterThan(room);
    expect(batch.vertices).toBe(shards.reduce((sum, shard) => sum + shard.count * 2, 0));
  });

  it('starts every frame empty', () => {
    const batch = createBatch();
    appendShard(batch, cutShard(plate, launch), fan, FOCAL);
    emptyBatch(batch);

    expect(batch.vertices).toBe(0);
    expect(batch.corners).toBe(0);
  });
});
