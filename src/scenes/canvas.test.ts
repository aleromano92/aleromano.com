import { describe, expect, it, vi } from 'vitest';
import {
  afterFirstPaint,
  between,
  canvasScale,
  clamp,
  oneAtATime,
  pick,
  rgba,
  sheetFor,
  shedLoad,
  whenPainted,
  type PaintScope,
} from './canvas';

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

describe('whenPainted', () => {
  function scope(supported: string[] | null = ['largest-contentful-paint']) {
    const frames: (() => void)[] = [];
    const timers: { run: () => void; delay: number }[] = [];
    const observers: { seen: (list: { getEntries(): object[] }) => void; watching: boolean; type?: string }[] = [];
    class Observer {
      static supportedEntryTypes = supported ?? [];
      private readonly record: (typeof observers)[number];

      constructor(seen: (typeof observers)[number]['seen']) {
        this.record = { seen, watching: false };
        observers.push(this.record);
      }

      observe(options: { type: string }): void {
        this.record.watching = true;
        this.record.type = options.type;
      }

      disconnect(): void {
        this.record.watching = false;
      }
    }
    const given: PaintScope = {
      PerformanceObserver: supported === null ? undefined : Observer,
      requestAnimationFrame: (callback) => frames.push(callback),
      setTimeout: (run, delay) => timers.push({ run, delay }),
    };
    const paints = (...elements: (Element | null)[]): void =>
      observers[0].seen({ getEntries: () => elements.map((element) => ({ element })) });
    return { given, frames, timers, observers, paints };
  }

  const portrait = { tagName: 'IMG' } as Element;
  const headline = { tagName: 'H1' } as Element;

  it('starts once the browser reports the element as painted, not for other paints before it', () => {
    const { given, observers, paints } = scope();
    const start = vi.fn();

    whenPainted(portrait, start, given);
    expect(observers[0].type).toBe('largest-contentful-paint');
    paints(headline);
    expect(start).not.toHaveBeenCalled();

    paints(headline, portrait);

    expect(start).toHaveBeenCalledOnce();
    expect(observers[0].watching).toBe(false);
  });

  it('stops waiting after two seconds, and starts only once if the paint is reported later', () => {
    const { given, timers, observers, paints } = scope();
    const start = vi.fn();

    whenPainted(portrait, start, given);
    expect(timers.map((timer) => timer.delay)).toEqual([2000]);
    timers[0].run();
    expect(start).toHaveBeenCalledOnce();
    expect(observers[0].watching).toBe(false);

    paints(portrait);
    expect(start).toHaveBeenCalledOnce();
  });

  it('starts only once when the timer runs after the paint', () => {
    const { given, timers, paints } = scope();
    const start = vi.fn();

    whenPainted(portrait, start, given);
    paints(portrait);
    timers[0].run();

    expect(start).toHaveBeenCalledOnce();
  });

  it.each([
    ['the browser does not report largest paints', ['paint'], portrait],
    ['the browser has no performance observer', null, portrait],
    ['there is no element to wait for', ['largest-contentful-paint'], null],
  ])('starts after the first paint when %s', (_case, supported, element) => {
    const { given, frames, timers, observers } = scope(supported);
    const start = vi.fn();

    whenPainted(element, start, given);
    expect(observers).toHaveLength(0);
    expect(start).not.toHaveBeenCalled();
    frames[0]();
    timers[0].run();

    expect(start).toHaveBeenCalledOnce();
  });
});

describe('sheetFor', () => {
  it('sizes a canvas in device pixels and keeps the scale that got it there', () => {
    expect(sheetFor(1000, 400, 4_000_000, 2)).toEqual({ width: 2000, height: 800, scale: 2 });
  });

  it('stays inside the pixel budget on a large window', () => {
    const sheet = sheetFor(2560, 480, 900_000, 2);

    expect(sheet.scale).toBeLessThan(1);
    expect(sheet.width * sheet.height).toBeLessThanOrEqual(900_000 * 1.01);
    expect(sheet.width / sheet.height).toBeCloseTo(2560 / 480, 1);
  });
});

describe('oneAtATime', () => {
  it('starts the work at once when nothing is running', () => {
    const work = vi.fn();

    oneAtATime(work).ask();

    expect(work).toHaveBeenCalledOnce();
  });

  it('runs the work once more, not once per request, after the running one is done', () => {
    const work = vi.fn();
    const turns = oneAtATime(work);

    turns.ask();
    turns.ask();
    turns.ask();
    turns.ask();
    expect(work).toHaveBeenCalledOnce();

    turns.done();
    expect(work).toHaveBeenCalledTimes(2);

    turns.done();
    expect(work).toHaveBeenCalledTimes(2);
  });

  it('is free again once the work is done and nobody was waiting', () => {
    const work = vi.fn();
    const turns = oneAtATime(work);

    turns.ask();
    turns.done();
    turns.ask();

    expect(work).toHaveBeenCalledTimes(2);
  });

  it('ignores a report of work that was never asked for', () => {
    const work = vi.fn();
    const turns = oneAtATime(work);

    turns.done();
    turns.ask();

    expect(work).toHaveBeenCalledOnce();
  });
});
