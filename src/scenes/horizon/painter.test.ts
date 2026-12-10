import { describe, expect, it, vi } from 'vitest';
import type { Sheet } from '../canvas';
import { horizonLayout } from './geometry';
import { createPainter, frameClock, paceOf, type Blueprint, type Canvases, type FrameClock, type Order } from './painter';
import { readTones } from './tones';

function seeded(seed = 7): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

interface FakeCanvas {
  width: number;
  height: number;
  settings: unknown;
  calls: string[];
  getContext(kind: string, settings?: unknown): unknown;
}

function fakeCanvas(drawable = true): FakeCanvas {
  const calls: string[] = [];
  const gradient = { addColorStop: () => undefined };
  const brush = new Proxy(
    {},
    {
      get: (_target, name) => (...args: unknown[]) => {
        calls.push(String(name));
        return String(name).startsWith('create') ? gradient : args.length;
      },
      set: () => true,
    },
  );
  const canvas: FakeCanvas = {
    width: 0,
    height: 0,
    settings: 'never asked',
    calls,
    getContext(_kind, settings) {
      canvas.settings = settings;
      return drawable ? brush : null;
    },
  };
  return canvas;
}

function manualClock() {
  let time = 1000;
  let nextHandle = 1;
  const waiting = new Map<number, (now: number) => void>();
  const clock: FrameClock = {
    request(frame) {
      waiting.set(nextHandle, frame);
      return nextHandle++;
    },
    cancel: (handle) => void waiting.delete(handle),
    now: () => time,
  };
  return {
    clock,
    waiting,
    tick(milliseconds = 16) {
      time += milliseconds;
      const frames = [...waiting.values()];
      waiting.clear();
      for (const frame of frames) frame(time);
    },
  };
}

const sheet = (width: number, height: number, scale: number): Sheet => ({ width, height, scale });

function blueprint(width = 1280): Blueprint {
  const tokens: Record<string, string> = { '--hz-shine': '0.34', '--hz-stars': '1', '--hz-under': '0' };
  return {
    layout: horizonLayout({ width, height: 760, bandHeight: 480, rem: 16, glowX: width * 0.7 }),
    tones: readTones((name) => tokens[name] ?? '250, 200, 120'),
    band: sheet(width * 2, 960, 2),
    beams: sheet(width, 480, 1),
  };
}

function studio(drawable = true) {
  const given = manualClock();
  const announce = vi.fn();
  const canvases = { band: fakeCanvas(drawable), beams: fakeCanvas() };
  const paint = createPainter(given.clock, seeded(), announce);
  const order = (next: Order): void => paint(next);
  const hand = (): void => order({ kind: 'canvases', ...(canvases as unknown as Canvases) });
  const beamFrames = (): number => canvases.beams.calls.filter((call) => call === 'clearRect').length;
  return { ...given, announce, canvases, order, hand, beamFrames };
}

describe('paceOf', () => {
  const seen = { visible: true, hidden: false, allowed: true, reduced: false };

  it('moves when the Scene is in view and motion is wanted', () => {
    expect(paceOf(seen)).toBe('moving');
  });

  it('rests while the Scene is scrolled away or the tab is hidden, whatever the motion setting', () => {
    expect(paceOf({ ...seen, visible: false })).toBe('resting');
    expect(paceOf({ ...seen, hidden: true })).toBe('resting');
    expect(paceOf({ ...seen, hidden: true, allowed: false, reduced: true })).toBe('resting');
  });

  it('shows a still frame under reduced motion and holds the current frame when the visitor pauses', () => {
    expect(paceOf({ ...seen, allowed: false, reduced: true })).toBe('still');
    expect(paceOf({ ...seen, allowed: false })).toBe('held');
  });
});

describe('frameClock', () => {
  it('uses the animation frames of the scope it runs in', () => {
    const scope = {
      requestAnimationFrame: vi.fn(() => 7),
      cancelAnimationFrame: vi.fn(),
      setTimeout: vi.fn(),
      clearTimeout: vi.fn(),
      performance: { now: () => 123 },
    };
    const frame = vi.fn();
    const clock = frameClock(scope);

    expect(clock.request(frame)).toBe(7);
    clock.cancel(7);

    expect(scope.requestAnimationFrame).toHaveBeenCalledWith(frame);
    expect(scope.cancelAnimationFrame).toHaveBeenCalledWith(7);
    expect(scope.setTimeout).not.toHaveBeenCalled();
    expect(clock.now()).toBe(123);
  });

  it('falls back to a timer of one frame where a worker has no animation frames', () => {
    let scheduled: { run: () => void; delay: number } | undefined;
    const scope = {
      setTimeout: (run: () => void, delay: number) => {
        scheduled = { run, delay };
        return 9;
      },
      clearTimeout: vi.fn(),
      performance: { now: () => 456 },
    };
    const frame = vi.fn();
    const clock = frameClock(scope);

    expect(clock.request(frame)).toBe(9);
    expect(scheduled?.delay).toBe(16);
    scheduled?.run();
    clock.cancel(9);

    expect(frame).toHaveBeenCalledWith(456);
    expect(scope.clearTimeout).toHaveBeenCalledWith(9);
  });
});

describe('the painter', () => {
  it('asks for a software canvas for what is drawn once, and an ordinary one for what moves', () => {
    const given = studio();

    given.hand();

    expect(given.canvases.band.settings).toEqual({ willReadFrequently: true });
    expect(given.canvases.beams.settings).toBeUndefined();
  });

  it('sizes both canvases from the blueprint, draws the band, and reports once it is done', () => {
    const given = studio();
    given.hand();

    given.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });

    expect([given.canvases.band.width, given.canvases.band.height]).toEqual([2560, 960]);
    expect([given.canvases.beams.width, given.canvases.beams.height]).toEqual([1280, 480]);
    expect(given.canvases.band.calls).toContain('stroke');
    expect(given.announce).toHaveBeenCalledOnce();
  });

  it('draws a frame of the beams on every animation frame while it is moving', () => {
    const given = studio();
    given.hand();
    given.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });
    expect(given.beamFrames()).toBe(0);

    given.tick();
    given.tick();
    given.tick();

    expect(given.beamFrames()).toBe(3);
    expect(given.waiting.size).toBe(1);
  });

  it('stops drawing while it rests and carries on when it moves again', () => {
    const given = studio();
    given.hand();
    given.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });
    given.tick();

    given.order({ kind: 'pace', pace: 'resting' });
    given.tick();
    given.tick();
    expect(given.beamFrames()).toBe(1);
    expect(given.waiting.size).toBe(0);

    given.order({ kind: 'pace', pace: 'moving' });
    given.tick();
    expect(given.beamFrames()).toBe(2);
  });

  it('never runs two loops at once, however often it is told to move', () => {
    const given = studio();
    given.hand();
    given.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });

    given.order({ kind: 'pace', pace: 'moving' });
    given.order({ kind: 'pace', pace: 'moving' });
    given.tick();

    expect(given.beamFrames()).toBe(1);
    expect(given.waiting.size).toBe(1);
  });

  it('draws one still frame under reduced motion, and again each time it is asked', () => {
    const given = studio();
    given.hand();

    given.order({ kind: 'build', blueprint: blueprint(), pace: 'still' });
    expect(given.beamFrames()).toBe(1);
    expect(given.waiting.size).toBe(0);

    given.order({ kind: 'pace', pace: 'still' });
    expect(given.beamFrames()).toBe(2);
  });

  it('holds the frame it is showing when the visitor pauses, and draws one only on an empty canvas', () => {
    const given = studio();
    given.hand();
    given.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });
    given.tick();

    given.order({ kind: 'pace', pace: 'held' });
    given.tick();
    expect(given.beamFrames()).toBe(1);

    given.order({ kind: 'build', blueprint: blueprint(900), pace: 'held' });
    expect(given.beamFrames()).toBe(2);
    given.order({ kind: 'pace', pace: 'held' });
    expect(given.beamFrames()).toBe(2);
  });

  it('keeps an empty canvas for later when it is built while resting', () => {
    const given = studio();
    given.hand();

    given.order({ kind: 'build', blueprint: blueprint(), pace: 'resting' });
    expect(given.beamFrames()).toBe(0);

    given.order({ kind: 'pace', pace: 'held' });
    expect(given.beamFrames()).toBe(1);
  });

  it('caps the time step of a frame that comes late, so the beams do not jump', () => {
    const given = studio();
    const short = studio();
    for (const each of [given, short]) {
      each.hand();
      each.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });
    }

    given.tick(5000);
    short.tick(50);

    expect(given.canvases.beams.calls).toEqual(short.canvases.beams.calls);
  });

  it('does nothing without canvases, or with one that cannot be drawn on', () => {
    const none = studio();
    none.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });
    none.order({ kind: 'pace', pace: 'moving' });
    none.tick();
    expect(none.announce).not.toHaveBeenCalled();
    expect(none.beamFrames()).toBe(0);

    const broken = studio(false);
    broken.hand();
    broken.order({ kind: 'build', blueprint: blueprint(), pace: 'moving' });
    broken.tick();
    expect(broken.announce).not.toHaveBeenCalled();
    expect(broken.beamFrames()).toBe(0);
  });
});
