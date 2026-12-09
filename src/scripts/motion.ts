import { readStored, writeStored } from './storage';

export const MOTION_KEY = 'motion';

type Listener = (allowed: boolean) => void;

export interface MotionEnvironment {
  reduced: { matches: boolean; addEventListener(type: 'change', listener: () => void): void };
  root: { toggleAttribute(name: string, force?: boolean): boolean };
  read(key: string): string | null;
  write(key: string, value: string): void;
}

export interface Motion {
  allowed(): boolean;
  reduced(): boolean;
  paused(): boolean;
  setPaused(paused: boolean): void;
  subscribe(listener: Listener): () => void;
}

export function createMotion(environment: MotionEnvironment): Motion {
  let paused = environment.read(MOTION_KEY) === 'off';
  const listeners = new Set<Listener>();
  const allowed = () => !environment.reduced.matches && !paused;
  const notify = () => listeners.forEach((listener) => listener(allowed()));

  environment.reduced.addEventListener('change', notify);
  environment.root.toggleAttribute('data-motion-off', paused);

  return {
    allowed,
    reduced: () => environment.reduced.matches,
    paused: () => paused,
    setPaused(next) {
      paused = next;
      environment.write(MOTION_KEY, next ? 'off' : 'on');
      environment.root.toggleAttribute('data-motion-off', next);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

let shared: Motion | undefined;

export function motion(): Motion {
  shared ??= createMotion({
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)'),
    root: document.documentElement,
    read: readStored,
    write: writeStored,
  });
  return shared;
}
