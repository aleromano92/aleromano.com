import { describe, expect, it, vi } from 'vitest';
import { createMotion, MOTION_KEY, type MotionEnvironment } from './motion';

function environment(overrides: { reduced?: boolean; stored?: string | null } = {}) {
  const store = new Map<string, string>();
  if (overrides.stored) store.set(MOTION_KEY, overrides.stored);
  const reducedListeners: Array<() => void> = [];
  const reduced = {
    matches: overrides.reduced ?? false,
    addEventListener: (_type: 'change', listener: () => void) => {
      reducedListeners.push(listener);
    },
  };
  const attributes = new Map<string, boolean>();
  const env: MotionEnvironment = {
    reduced,
    root: {
      toggleAttribute: (name, force) => {
        attributes.set(name, Boolean(force));
        return Boolean(force);
      },
    },
    read: (key) => store.get(key) ?? null,
    write: (key, value) => {
      store.set(key, value);
    },
  };
  return { env, store, attributes, reduced, changeReduced: () => reducedListeners.forEach((listener) => listener()) };
}

describe('motion preference', () => {
  it('allows motion by default', () => {
    const { env, attributes } = environment();
    const motion = createMotion(env);
    expect(motion.allowed()).toBe(true);
    expect(motion.paused()).toBe(false);
    expect(attributes.get('data-motion-off')).toBe(false);
  });

  it('starts paused when the visitor paused it on an earlier visit', () => {
    const { env, attributes } = environment({ stored: 'off' });
    const motion = createMotion(env);
    expect(motion.allowed()).toBe(false);
    expect(motion.paused()).toBe(true);
    expect(attributes.get('data-motion-off')).toBe(true);
  });

  it('never allows motion when the system asks for reduced motion', () => {
    const { env } = environment({ reduced: true });
    const motion = createMotion(env);
    motion.setPaused(false);
    expect(motion.allowed()).toBe(false);
  });

  it('stores the choice, marks the root and tells subscribers', () => {
    const { env, store, attributes } = environment();
    const motion = createMotion(env);
    const listener = vi.fn();
    motion.subscribe(listener);

    motion.setPaused(true);
    expect(store.get(MOTION_KEY)).toBe('off');
    expect(attributes.get('data-motion-off')).toBe(true);
    expect(listener).toHaveBeenLastCalledWith(false);

    motion.setPaused(false);
    expect(store.get(MOTION_KEY)).toBe('on');
    expect(listener).toHaveBeenLastCalledWith(true);
  });

  it('tells subscribers when the system preference changes', () => {
    const { env, reduced, changeReduced } = environment();
    const motion = createMotion(env);
    const listener = vi.fn();
    motion.subscribe(listener);
    reduced.matches = true;
    changeReduced();
    expect(listener).toHaveBeenCalledWith(false);
  });

  it('stops telling a listener that unsubscribed', () => {
    const { env } = environment();
    const motion = createMotion(env);
    const listener = vi.fn();
    const unsubscribe = motion.subscribe(listener);
    unsubscribe();
    motion.setPaused(true);
    expect(listener).not.toHaveBeenCalled();
  });

  it('reports the system preference separately from the pause', () => {
    expect(createMotion(environment({ reduced: true }).env).reduced()).toBe(true);
    expect(createMotion(environment({ stored: 'off' }).env).reduced()).toBe(false);
  });
});
