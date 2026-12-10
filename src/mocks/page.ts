import { parseHTML } from 'linkedom';
import { vi } from 'vitest';

type Details = Record<string, unknown>;
type Listener = (event: Details) => void;
type Sighting = { target: Element; isIntersecting: boolean };

export interface PageOptions {
  address?: string;
  reducedMotion?: boolean;
  stored?: Record<string, string>;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

let focused: Element | null = null;
let watchers: Watcher[] = [];

class Watcher {
  readonly targets = new Set<Element>();

  constructor(readonly notify: (sightings: Sighting[]) => void) {
    watchers.push(this);
  }

  observe(target: Element): void {
    this.targets.add(target);
  }

  unobserve(target: Element): void {
    this.targets.delete(target);
  }

  disconnect(): void {
    this.targets.clear();
  }
}

class Dialog {
  static [Symbol.hasInstance](node: unknown): boolean {
    return (node as { tagName?: string } | null)?.tagName === 'DIALOG';
  }
}

export class FakeWindow {
  scrollY = 0;
  innerHeight = 800;
  innerWidth = 1280;
  readonly IntersectionObserver = Watcher;
  private readonly listeners = new Map<string, Set<Listener>>();

  constructor(
    readonly location: URL,
    readonly document: Document,
    private readonly reducedMotion: boolean,
  ) {}

  addEventListener(type: string, listener: Listener): void {
    const known = this.listeners.get(type) ?? new Set<Listener>();
    known.add(listener);
    this.listeners.set(type, known);
  }

  fire(type: string, details: Details = {}): void {
    for (const listener of this.listeners.get(type) ?? []) listener({ type, ...details });
  }

  setTimeout(handler: () => void, delay?: number): ReturnType<typeof setTimeout> {
    return setTimeout(handler, delay);
  }

  matchMedia(query: string): { matches: boolean; addEventListener: () => void } {
    return { matches: query.includes('reduce') && this.reducedMotion, addEventListener: () => undefined };
  }
}

export interface TestPage {
  window: FakeWindow;
  document: Document;
  root: HTMLElement;
  stored: Map<string, string>;
  one<T extends HTMLElement = HTMLElement>(selector: string): T;
  fire(target: string | EventTarget, type: string, details?: Details): Event;
  click(target: string | EventTarget, details?: Details): Event;
  press(key: string): void;
  focused(): Element | null;
  place(target: string | Element, box: Partial<Box>): void;
  show(target: string | Element): void;
}

function equip(dom: Window & typeof globalThis): void {
  Object.defineProperties(dom.HTMLElement.prototype, {
    open: {
      configurable: true,
      get(this: Element) {
        return this.hasAttribute('open');
      },
    },
    showModal: {
      configurable: true,
      value(this: Element) {
        this.setAttribute('open', '');
      },
    },
    close: {
      configurable: true,
      value(this: Element) {
        this.removeAttribute('open');
        this.dispatchEvent(new dom.Event('close'));
      },
    },
    focus: {
      configurable: true,
      value(this: Element) {
        focused = this;
      },
    },
    scrollIntoView: { configurable: true, value: () => undefined },
    reset: {
      configurable: true,
      value(this: Element) {
        for (const field of this.querySelectorAll('input, textarea')) {
          field.removeAttribute('checked');
          if (field.getAttribute('type') !== 'radio') (field as HTMLInputElement).value = '';
        }
      },
    },
  });
  Object.defineProperty(dom.HTMLInputElement.prototype, 'checked', {
    configurable: true,
    get(this: Element) {
      return this.hasAttribute('checked');
    },
    set(this: Element, checked: boolean) {
      this.toggleAttribute('checked', checked);
    },
  });
  Object.defineProperty(dom.HTMLAnchorElement.prototype, 'hash', {
    configurable: true,
    get(this: Element) {
      const href = this.getAttribute('href') ?? '';
      return href.includes('#') ? href.slice(href.indexOf('#')) : '';
    },
  });
}

function storage(stored: Map<string, string>): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  return {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => {
      stored.set(key, String(value));
    },
    removeItem: (key) => {
      stored.delete(key);
    },
  };
}

export function openPage(body: string, options: PageOptions = {}): TestPage {
  const dom = parseHTML(`<!doctype html><html><head></head><body>${body}</body></html>`);
  const document = dom.document;
  const location = new URL(options.address ?? 'https://aleromano.com/');
  const window = new FakeWindow(location, document, options.reducedMotion ?? false);
  const stored = new Map(Object.entries(options.stored ?? {}));
  focused = null;
  watchers = [];
  equip(dom);
  Object.defineProperty(document, 'activeElement', { configurable: true, get: () => focused });

  vi.stubGlobal('window', window);
  vi.stubGlobal('document', document);
  vi.stubGlobal('location', location);
  vi.stubGlobal('localStorage', storage(stored));
  vi.stubGlobal('Element', dom.Element);
  vi.stubGlobal('HTMLElement', dom.HTMLElement);
  vi.stubGlobal('HTMLAnchorElement', dom.HTMLAnchorElement);
  vi.stubGlobal('HTMLDialogElement', Dialog);
  vi.stubGlobal('CustomEvent', dom.CustomEvent);
  vi.stubGlobal('IntersectionObserver', Watcher);

  const one = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const found = document.querySelector<T>(selector);
    if (!found) throw new Error(`Nothing matches ${selector}`);
    return found;
  };
  const resolve = <T extends EventTarget>(target: string | T): T | HTMLElement =>
    typeof target === 'string' ? one(target) : target;
  const fire = (target: string | EventTarget, type: string, details: Details = {}): Event => {
    const event = Object.assign(new dom.Event(type, { bubbles: true, cancelable: true }), details);
    resolve(target).dispatchEvent(event);
    return event;
  };

  return {
    window,
    document,
    root: document.documentElement,
    stored,
    one,
    fire,
    click: (target, details) => fire(target, 'click', details),
    press: (key) => {
      fire(document, 'keydown', { key });
    },
    focused: () => focused,
    place(target, box) {
      const full = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, ...box };
      Object.defineProperty(resolve(target), 'getBoundingClientRect', { configurable: true, value: () => full });
    },
    show(target) {
      const element = resolve(target);
      for (const watcher of [...watchers]) {
        if (watcher.targets.has(element)) watcher.notify([{ target: element, isIntersecting: true }]);
      }
    },
  };
}

export function closePage(): void {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
}

export function settled(): Promise<void> {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}
