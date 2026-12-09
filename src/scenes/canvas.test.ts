import { describe, expect, it, vi } from 'vitest';
import { afterFirstPaint, between, canvasScale, clamp, pick, rgba, shedLoad } from './canvas';

describe('clamp', () => {
  it('keeps a value inside its range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe('between and pick', () => {
  it('map a random number onto a range or a list', () => {
    expect(between(() => 0, 2, 6)).toBe(2);
    expect(between(() => 0.5, 2, 6)).toBe(4);
    expect(pick(() => 0, ['a', 'b', 'c'])).toBe('a');
    expect(pick(() => 0.99, ['a', 'b', 'c'])).toBe('c');
  });
});

describe('canvasScale', () => {
  it('uses the device ratio when the canvas fits its pixel budget', () => {
    expect(canvasScale(1000, 500, 2_600_000, 1)).toBe(1);
    expect(canvasScale(500, 500, 2_600_000, 2)).toBe(2);
  });

  it('never goes above twice the CSS size', () => {
    expect(canvasScale(100, 100, 2_600_000, 3)).toBe(2);
  });

  it('renders below native resolution when the window is too large', () => {
    const scale = canvasScale(2560, 1440, 900_000, 2);
    expect(scale).toBeCloseTo(Math.sqrt(900_000 / (2560 * 1440)), 6);
    expect(2560 * scale * 1440 * scale).toBeCloseTo(900_000, 0);
  });

  it('survives an empty canvas and a missing device ratio', () => {
    expect(canvasScale(0, 0, 1000, 0)).toBe(1);
  });
});

describe('rgba', () => {
  it('writes a tone with a clamped alpha', () => {
    expect(rgba('255, 200, 70', 0.5)).toBe('rgba(255, 200, 70,0.500)');
    expect(rgba('1, 2, 3', 4)).toBe('rgba(1, 2, 3,1.000)');
    expect(rgba('1, 2, 3', -1)).toBe('rgba(1, 2, 3,0.000)');
  });
});

describe('shedLoad', () => {
  it('follows the frame time as a running average', () => {
    const guard = shedLoad({ load: 0.016, count: 200 }, 0.016, 90);
    expect(guard.count).toBe(200);
    expect(guard.load).toBeCloseTo(0.016, 6);
  });

  it('drops a fifth of the particles when frames get slow', () => {
    expect(shedLoad({ load: 0.03, count: 200 }, 0.04, 90)).toEqual({ load: 0.016, count: 160 });
  });

  it('never sheds below the floor', () => {
    const guard = shedLoad({ load: 0.03, count: 90 }, 0.04, 90);
    expect(guard.count).toBe(90);
    expect(guard.load).toBeGreaterThan(0.024);
  });
});

describe('afterFirstPaint', () => {
  it('starts the work in a task of its own after the next frame, so that frame is painted first', () => {
    const frames: (() => void)[] = [];
    const tasks: { run: () => void; delay: number }[] = [];
    const start = vi.fn();

    afterFirstPaint(start, {
      requestAnimationFrame: (callback) => frames.push(callback),
      setTimeout: (run, delay) => tasks.push({ run, delay }),
    });
    expect(frames).toHaveLength(1);
    expect(tasks).toHaveLength(0);

    frames[0]();
    expect(start).not.toHaveBeenCalled();
    expect(tasks.map((task) => task.delay)).toEqual([0]);

    tasks[0].run();
    expect(start).toHaveBeenCalledTimes(1);
  });
});
