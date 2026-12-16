import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage } from '../mocks/page';
import { listenForSignal } from './away';

const PAGE = `
  <p data-away-status data-waiting="Listening again in {s} s" data-listening="Listening…"></p>
  <i data-away-fuse></i>
  <button data-away-now>Try now</button>`;

describe('the away page listening for the site', () => {
  let reload: ReturnType<typeof vi.fn>;
  let answer: ReturnType<typeof vi.fn>;

  function start(status: number | 'unreachable', retrySeconds = '3') {
    vi.useFakeTimers();
    const page = openPage(PAGE, { address: 'https://aleromano.com/blog' });
    page.document.documentElement.setAttribute('data-retry-seconds', retrySeconds);
    reload = vi.fn();
    Object.assign(location, { reload });
    answer = vi.fn(() => (status === 'unreachable' ? Promise.reject(new Error('offline')) : Promise.resolve({ status })));
    vi.stubGlobal('fetch', answer);
    listenForSignal();
    return page;
  }

  function statusText(): string {
    return document.querySelector('[data-away-status]')?.textContent ?? '';
  }

  beforeEach(() => vi.useRealTimers());

  afterEach(() => {
    vi.useRealTimers();
    closePage();
  });

  it('counts down to the next attempt in the visitor’s language', async () => {
    start(503);

    expect(statusText()).toBe('Listening again in 3 s');
    await vi.advanceTimersByTimeAsync(1000);
    expect(statusText()).toBe('Listening again in 2 s');
    expect(answer).not.toHaveBeenCalled();
  });

  it('asks for the same address without a body when the countdown ends, and starts again while the site is down', async () => {
    start(503);

    await vi.advanceTimersByTimeAsync(3000);

    expect(answer).toHaveBeenCalledWith('https://aleromano.com/blog', { method: 'HEAD', cache: 'no-store' });
    expect(reload).not.toHaveBeenCalled();
    expect(statusText()).toBe('Listening again in 3 s');
  });

  it('brings the visitor in as soon as the site answers', async () => {
    start(200);

    await vi.advanceTimersByTimeAsync(3000);

    expect(reload).toHaveBeenCalledOnce();
  });

  it('counts a page the site answers with a 404 as the site being back', async () => {
    start(404);

    await vi.advanceTimersByTimeAsync(3000);

    expect(reload).toHaveBeenCalledOnce();
  });

  it('keeps waiting when the network itself fails', async () => {
    start('unreachable');

    await vi.advanceTimersByTimeAsync(3000);

    expect(reload).not.toHaveBeenCalled();
    expect(statusText()).toBe('Listening again in 3 s');
  });

  it('tries at once when the visitor asks, and says it is listening', async () => {
    const page = start(503);
    let release: (reply: { status: number }) => void = () => undefined;
    answer.mockImplementationOnce(() => new Promise((resolve) => (release = resolve)));

    (page.document.querySelector('[data-away-now]') as HTMLElement).click();
    expect(statusText()).toBe('Listening…');
    (page.document.querySelector('[data-away-now]') as HTMLElement).click();
    await vi.advanceTimersByTimeAsync(5000);
    expect(answer).toHaveBeenCalledOnce();

    release({ status: 200 });
    await vi.advanceTimersByTimeAsync(0);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('restarts the fuse after an attempt that failed', async () => {
    const page = start(503);
    const animation = { currentTime: 4000 };
    Object.assign(page.document.querySelector('[data-away-fuse]') as Element, { getAnimations: () => [animation] });

    await vi.advanceTimersByTimeAsync(3000);

    expect(animation.currentTime).toBe(0);
  });

  it('falls back to five seconds and to no text when the page gives it nothing', async () => {
    vi.useFakeTimers();
    openPage('<button data-away-now></button>');
    vi.stubGlobal('fetch', (answer = vi.fn(() => Promise.resolve({ status: 503 }))));
    listenForSignal();

    await vi.advanceTimersByTimeAsync(4000);
    expect(answer).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(answer).toHaveBeenCalledOnce();
  });
});
