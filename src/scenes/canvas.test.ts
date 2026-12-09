import { describe, expect, it, vi } from 'vitest';
import { afterFirstPaint, afterIntro, between, canvasScale, clamp, pick, rgba, shedLoad, type PaintClock } from './canvas';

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

describe('afterIntro', () => {
  function clock(): { clock: PaintClock; paintAndRun: () => void; waiting: () => number } {
    const frames: (() => void)[] = [];
    const tasks: (() => void)[] = [];
    return {
      clock: { requestAnimationFrame: (callback) => frames.push(callback), setTimeout: (run) => tasks.push(run) },
      paintAndRun: () => {
        frames.splice(0).forEach((frame) => frame());
        tasks.splice(0).forEach((task) => task());
      },
      waiting: () => frames.length,
    };
  }

  function animation(): { finished: Promise<void>; end: () => void; cancel: () => void } {
    let end = (): void => undefined;
    let cancel = (): void => undefined;
    const finished = new Promise<void>((resolve, reject) => {
      end = resolve;
      cancel = () => reject(new Error('cancelled'));
    });
    return { finished, end, cancel };
  }

  it('holds the work back until every animation of the intro has ended', async () => {
    const given = clock();
    const first = animation();
    const last = animation();
    const start = vi.fn();

    const armed = afterIntro([first, last], start, given.clock);
    first.end();
    await Promise.resolve();
    expect(given.waiting()).toBe(0);

    last.end();
    await armed;
    expect(start).not.toHaveBeenCalled();
    given.paintAndRun();
    expect(start).toHaveBeenCalledOnce();
  });

  it('does not wait for ever on an animation that was cancelled', async () => {
    const given = clock();
    const cancelled = animation();
    const start = vi.fn();

    const armed = afterIntro([cancelled], start, given.clock);
    cancelled.cancel();
    await armed;
    given.paintAndRun();

    expect(start).toHaveBeenCalledOnce();
  });

  it('starts after the first paint when the page has no intro', async () => {
    const given = clock();
    const start = vi.fn();

    await afterIntro([], start, given.clock);
    expect(start).not.toHaveBeenCalled();
    given.paintAndRun();

    expect(start).toHaveBeenCalledOnce();
  });
});
