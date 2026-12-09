import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, settled, type PageOptions, type TestPage } from '../mocks/page';
import { inView, linkTo, pagePath } from './page-morph';

const HERE = 'https://aleromano.com/blog';

describe('the path of a page', () => {
  it('is the path of an address on this site, without a trailing slash, query or fragment', () => {
    expect(pagePath('https://aleromano.com/posts/my-post/', HERE)).toBe('/posts/my-post');
    expect(pagePath('/it/posts/my-post?from=home#title', HERE)).toBe('/it/posts/my-post');
    expect(pagePath('https://aleromano.com/', HERE)).toBe('/');
  });

  it('is unknown for another site, for no address and for a broken one', () => {
    expect(pagePath('https://example.com/posts/my-post', HERE)).toBeNull();
    expect(pagePath(null, HERE)).toBeNull();
    expect(pagePath(undefined, HERE)).toBeNull();
    expect(pagePath('', HERE)).toBeNull();
    expect(pagePath('https://', HERE)).toBeNull();
  });
});

describe('the Card that leads to a page', () => {
  const links = [
    { href: 'https://aleromano.com/posts/first', name: 'first' },
    { href: 'https://aleromano.com/posts/second/', name: 'second' },
    { href: 'https://aleromano.com/posts/second', name: 'second again' },
  ];

  it('is the first one whose link has the same path', () => {
    expect(linkTo(links, '/posts/second', HERE)?.name).toBe('second');
    expect(linkTo(links, '/posts/first', HERE)?.name).toBe('first');
  });

  it('does not exist for a page no Card leads to, or for an unknown page', () => {
    expect(linkTo(links, '/about', HERE)).toBeUndefined();
    expect(linkTo(links, null, HERE)).toBeUndefined();
  });
});

describe('a Card in view', () => {
  it('overlaps the window, even partly', () => {
    expect(inView({ top: 100, bottom: 400 }, 800)).toBe(true);
    expect(inView({ top: -200, bottom: 10 }, 800)).toBe(true);
    expect(inView({ top: 790, bottom: 1200 }, 800)).toBe(true);
  });

  it('is not one scrolled above or below the window', () => {
    expect(inView({ top: -400, bottom: 0 }, 800)).toBe(false);
    expect(inView({ top: 800, bottom: 1200 }, 800)).toBe(false);
  });
});

describe('initPageMorph', () => {
  const LIST = `
    <ul>
      <li class="card">
        <div class="card-img"><img src="/first.webp" alt=""></div>
        <h3 class="card-title"><a class="tlink" href="/posts/first">First</a></h3>
      </li>
      <li class="card">
        <div class="card-img"><img src="/second.webp" alt=""></div>
        <h3 class="card-title"><a class="tlink" href="/posts/second">Second</a></h3>
      </li>
    </ul>
    <a class="elsewhere" href="/about">About</a>
    <p class="plain">Text</p>`;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(closePage);

  async function start(options: PageOptions = {}): Promise<TestPage> {
    const page = openPage(LIST, { address: 'https://aleromano.com/blog', ...options });
    (await import('./page-morph')).initPageMorph();
    page.place('.card:nth-child(1)', { top: 100, bottom: 500 });
    page.place('.card:nth-child(2)', { top: 100, bottom: 500 });
    return page;
  }

  function transition() {
    let finish = (): void => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    return { finish, viewTransition: { finished, ready: Promise.resolve(), skipTransition: vi.fn() } };
  }

  const leaveFor = (page: TestPage, url: string | null, given = transition()) => {
    page.window.fire('pageswap', { viewTransition: given.viewTransition, activation: url ? { entry: { url } } : null });
    return given;
  };

  const marked = (page: TestPage) =>
    [...page.document.querySelectorAll('[data-morph]')].map(
      (part) => `${part.getAttribute('data-morph')}: ${part.getAttribute('src') ?? part.textContent}`,
    );

  it('marks the image and the title of the Card that leads to the page being opened', async () => {
    const page = await start();

    leaveFor(page, 'https://aleromano.com/posts/second');

    expect(marked(page)).toEqual(['image: /second.webp', 'title: Second']);
  });

  it('falls back to the link just followed when the browser does not name the destination', async () => {
    const page = await start();

    page.click('.card:nth-child(1) a');
    leaveFor(page, null);

    expect(marked(page)).toEqual(['image: /first.webp', 'title: First']);
  });

  it('forgets the link once something that is not a link is clicked', async () => {
    const page = await start();
    page.click('.card:nth-child(1) a');

    page.click('.plain');
    leaveFor(page, null);

    expect(marked(page)).toEqual([]);
  });

  it('marks one Card at a time', async () => {
    const page = await start();
    leaveFor(page, 'https://aleromano.com/posts/first');

    leaveFor(page, 'https://aleromano.com/posts/second');

    expect(marked(page)).toEqual(['image: /second.webp', 'title: Second']);
  });

  it('marks nothing when no Card leads to the page, clearing earlier marks', async () => {
    const page = await start();
    leaveFor(page, 'https://aleromano.com/posts/first');

    leaveFor(page, 'https://aleromano.com/about');

    expect(marked(page)).toEqual([]);
  });

  it('does not mark a Card that is out of view', async () => {
    const page = await start();
    page.place('.card:nth-child(2)', { top: 900, bottom: 1300 });

    leaveFor(page, 'https://aleromano.com/posts/second');

    expect(marked(page)).toEqual([]);
  });

  it('leaves a navigation without a transition alone', async () => {
    const page = await start();

    page.window.fire('pageswap', { viewTransition: null, activation: { entry: { url: 'https://aleromano.com/posts/first' } } });

    expect(marked(page)).toEqual([]);
  });

  it('skips the transition while motion is paused', async () => {
    const page = await start({ stored: { motion: 'off' } });

    const leaving = leaveFor(page, 'https://aleromano.com/posts/first');
    const arriving = transition();
    page.window.fire('pagereveal', { viewTransition: arriving.viewTransition });

    expect(leaving.viewTransition.skipTransition).toHaveBeenCalled();
    expect(arriving.viewTransition.skipTransition).toHaveBeenCalled();
    expect(marked(page)).toEqual([]);
  });

  it('keeps the marks while the page is being revealed and removes them afterwards', async () => {
    const page = await start();
    leaveFor(page, 'https://aleromano.com/posts/first');
    const arriving = transition();

    page.window.fire('pagereveal', { viewTransition: arriving.viewTransition });
    expect(marked(page)).toHaveLength(2);
    expect(arriving.viewTransition.skipTransition).not.toHaveBeenCalled();

    arriving.finish();
    await settled();
    expect(marked(page)).toEqual([]);
  });

  it('removes the marks at once when the page is shown without a transition', async () => {
    const page = await start();
    leaveFor(page, 'https://aleromano.com/posts/first');

    page.window.fire('pagereveal', { viewTransition: null });

    expect(marked(page)).toEqual([]);
  });
});
