import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, type PageOptions, type TestPage } from '../mocks/page';

const BODY = `
  <div data-ticker><div class="ticker-track"><ul aria-label="Topics"><li>One</li><li>Two</li></ul></div></div>
  <div data-ticker><div class="ticker-track"></div></div>
  <div data-term><span data-type="git log"></span><ol class="log"><li>first</li><li>second</li></ol></div>`;

async function start(options: PageOptions = {}, body = BODY): Promise<TestPage> {
  const page = openPage(body, options);
  const { initHome } = await import('./home');
  initHome();
  return page;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(closePage);

describe('the ticker', () => {
  it('repeats its list for a seamless loop and hides the copies from screen readers', async () => {
    const page = await start();

    const lists = [...page.document.querySelectorAll('.ticker-track ul')];

    expect(lists).toHaveLength(4);
    expect(lists[0].getAttribute('aria-label')).toBe('Topics');
    expect(lists[0].hasAttribute('aria-hidden')).toBe(false);
    for (const copy of lists.slice(1)) {
      expect(copy.getAttribute('aria-hidden')).toBe('true');
      expect(copy.hasAttribute('aria-label')).toBe(false);
      expect(copy.textContent).toBe('OneTwo');
    }
  });
});

describe('the terminal', () => {
  const typed = (page: TestPage) => page.one('[data-type]').textContent;
  const linesOn = (page: TestPage) =>
    [...page.document.querySelectorAll('.log li')].map((line) => line.classList.contains('on'));

  it('types its command once it scrolls into view, then shows the lines one after another', async () => {
    const page = await start();
    expect(page.one('[data-term]').hasAttribute('data-armed')).toBe(false);

    page.show('[data-term]');
    expect(page.one('[data-term]').hasAttribute('data-armed')).toBe(true);
    expect(typed(page)).toBe('g');

    vi.advanceTimersByTime(36);
    expect(typed(page)).toBe('gi');

    vi.advanceTimersByTime(36 * 5);
    expect(typed(page)).toBe('git log');
    expect(linesOn(page)).toEqual([false, false]);

    vi.advanceTimersByTime(279);
    expect(linesOn(page)).toEqual([false, false]);

    vi.advanceTimersByTime(2);
    expect(linesOn(page)).toEqual([true, false]);

    vi.advanceTimersByTime(120);
    expect(linesOn(page)).toEqual([true, true]);
  });

  it('types only the first time it comes into view', async () => {
    const page = await start();
    page.show('[data-term]');
    vi.advanceTimersByTime(36 * 6);

    page.show('[data-term]');

    expect(typed(page)).toBe('git log');
  });

  it('stays as written when motion is off', async () => {
    const page = await start({ reducedMotion: true });

    page.show('[data-term]');
    vi.advanceTimersByTime(5000);

    expect(page.one('[data-term]').hasAttribute('data-armed')).toBe(false);
    expect(typed(page)).toBe('');
    expect(linesOn(page)).toEqual([false, false]);
  });

  it('is skipped in a browser that cannot tell when it is in view', async () => {
    const page = openPage(BODY);
    Reflect.deleteProperty(page.window, 'IntersectionObserver');
    const { initHome } = await import('./home');

    initHome();
    page.show('[data-term]');

    expect(page.one('[data-term]').hasAttribute('data-armed')).toBe(false);
  });

  it('has nothing to type in a terminal without a command', async () => {
    const page = await start({}, '<div data-term><ol class="log"><li>only</li></ol></div>');

    page.show('[data-term]');
    vi.advanceTimersByTime(5000);

    expect(page.one('[data-term]').hasAttribute('data-armed')).toBe(false);
  });
});
