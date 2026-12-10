import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, settled, type TestPage } from '../mocks/page';
import { initAnalytics, trackEvent } from './analytics';

const BODY = `
  <a id="cta" href="/blog"><span>Read the blog</span></a>
  <button><span class="inner">Pause</span></button>
  <p class="plain">Text</p>`;

const send = vi.fn<typeof fetch>();

function start(address = 'https://aleromano.com/posts/my-post?from=home'): TestPage {
  const page = openPage(BODY, { address });
  initAnalytics();
  return page;
}

const sent = () => send.mock.calls.map(([, request]) => JSON.parse(String(request?.body)));

beforeEach(() => {
  vi.stubEnv('DEV', false);
  send.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', send);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  closePage();
});

describe('page analytics', () => {
  it('reports a page view with the path, as a request that survives leaving the page', () => {
    start();

    expect(send).toHaveBeenCalledWith('/api/analytics/collect', {
      method: 'POST',
      body: JSON.stringify({ type: 'page_view', path: '/posts/my-post' }),
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    });
  });

  it('adds where the visitor came from when the browser tells', () => {
    const page = openPage(BODY);
    Object.defineProperty(page.document, 'referrer', { configurable: true, value: 'https://example.com/' });

    initAnalytics();

    expect(sent()).toEqual([{ type: 'page_view', path: '/', referer: 'https://example.com/' }]);
  });

  it('reports a click on a link with its text and destination', () => {
    const page = start();

    page.click('#cta span');

    expect(sent()[1]).toEqual({
      type: 'click',
      path: '/posts/my-post',
      elementTag: 'a',
      elementId: 'cta',
      elementText: 'Read the blog',
      href: '/blog',
    });
  });

  it('reports a click on a button, and nothing for a click on plain content', () => {
    const page = start();

    page.click('.inner');
    page.click('.plain');
    page.click(page.document);

    expect(sent().slice(1)).toEqual([{ type: 'click', path: '/posts/my-post', elementTag: 'button', elementText: 'Pause' }]);
  });

  describe('time on page', () => {
    const now = vi.fn<() => number>();

    beforeEach(() => {
      vi.spyOn(performance, 'now').mockImplementation(() => now());
    });

    function startAt(time: number): TestPage {
      now.mockReturnValue(time);
      return start();
    }

    const durations = () =>
      sent()
        .filter((event) => event.type === 'time_on_page')
        .map((event) => event.duration);

    it('is reported once, when the page is left', () => {
      const page = startAt(1000);
      now.mockReturnValue(3500.4);

      page.window.fire('pagehide');
      page.window.fire('pagehide');

      expect(durations()).toEqual([2500]);
    });

    it('is reported when the tab is hidden, not when it comes back', () => {
      const page = startAt(0);
      now.mockReturnValue(4000);
      const becomes = (visibility: string) => {
        Object.defineProperty(page.document, 'visibilityState', { configurable: true, value: visibility });
        page.fire(page.document, 'visibilitychange');
      };

      becomes('visible');
      expect(durations()).toEqual([]);

      becomes('hidden');
      page.window.fire('pagehide');
      expect(durations()).toEqual([4000]);
    });

    it('is not reported for a visit shorter than a second', () => {
      const page = startAt(0);
      now.mockReturnValue(999);

      page.window.fire('pagehide');

      expect(durations()).toEqual([]);
    });
  });

  it('reports nothing for a visitor who asked not to be tracked', () => {
    vi.stubGlobal('navigator', { globalPrivacyControl: true });

    const page = start();
    page.click('#cta');
    trackEvent({ type: 'ai_feature', path: '/posts/my-post' });

    expect(send).not.toHaveBeenCalled();
  });

  it('reports nothing during development', () => {
    vi.stubEnv('DEV', true);

    const page = start();
    page.click('#cta');
    trackEvent({ type: 'ai_feature', path: '/posts/my-post' });

    expect(send).not.toHaveBeenCalled();
  });

  it('reports an event a script asks for', () => {
    openPage(BODY);

    trackEvent({ type: 'ai_feature', path: '/posts/my-post', elementId: 'ai-feature-clicked', elementText: 'tldr' });

    expect(sent()).toEqual([
      { type: 'ai_feature', path: '/posts/my-post', elementId: 'ai-feature-clicked', elementText: 'tldr' },
    ]);
  });

  it('never lets a failed report break the page', async () => {
    send.mockRejectedValueOnce(new Error('offline')).mockImplementationOnce(() => {
      throw new Error('blocked');
    });

    const page = start();
    expect(() => page.click('#cta')).not.toThrow();
    await settled();

    expect(send).toHaveBeenCalledTimes(2);
  });
});
