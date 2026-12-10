import { afterEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, settled, type PageOptions, type TestPage } from '../mocks/page';
import { deckUrl } from '../utils/deck-url';
import { armPageMorph, inView, isDeck, linkTo, pageMorphScript, pagePath } from './page-morph';

const HERE = 'https://aleromano.com/blog';

describe('a deck', () => {
  it('is recognised by the path the site gives every deck, in both languages', () => {
    expect(isDeck(pagePath(deckUrl('my-post', 'en'), HERE))).toBe(true);
    expect(isDeck(pagePath(`${deckUrl('my-post', 'it')}#/3`, HERE))).toBe(true);
  });

  it('is not a post, a page that only mentions it, or an address elsewhere', () => {
    expect(isDeck('/posts/my-post')).toBe(false);
    expect(isDeck('/posts/present-well')).toBe(false);
    expect(isDeck('/posts/my-post/present/notes')).toBe(false);
    expect(isDeck(null)).toBe(false);
  });
});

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

function openList(options: PageOptions = {}): TestPage {
  const page = openPage(LIST, { address: 'https://aleromano.com/blog', ...options });
  page.place('.card:nth-child(1)', { top: 100, bottom: 500 });
  page.place('.card:nth-child(2)', { top: 100, bottom: 500 });
  return page;
}

function transition() {
  let finish = (): void => undefined;
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  return {
    finish,
    viewTransition: { finished, ready: Promise.resolve(), updateCallbackDone: Promise.resolve(), skipTransition: vi.fn() },
  };
}

function aborted() {
  const given = transition();
  const abort = (): Promise<void> => Promise.reject(new Error('Transition was aborted'));
  return {
    ...given,
    viewTransition: { ...given.viewTransition, ready: abort(), updateCallbackDone: abort(), finished: abort() },
  };
}

function leaveFor(page: TestPage, url: string | null, given = transition()) {
  page.window.fire('pageswap', { viewTransition: given.viewTransition, activation: url ? { entry: { url } } : null });
  return given;
}

function arriveFrom(page: TestPage, from: { browser?: string; referrer?: string }, given = transition()) {
  Object.assign(page.window, { navigation: from.browser ? { activation: { from: { url: from.browser } } } : undefined });
  Object.defineProperty(page.document, 'referrer', { value: from.referrer ?? '', configurable: true });
  page.window.fire('pagereveal', { viewTransition: given.viewTransition });
  return given;
}

function marked(page: TestPage): string[] {
  return [...page.document.querySelectorAll('[data-morph]')].map(
    (part) => `${part.getAttribute('data-morph')}: ${part.getAttribute('src') ?? part.textContent}`,
  );
}

describe('armPageMorph, when a page is left', () => {
  afterEach(closePage);

  function start(options: PageOptions = {}): TestPage {
    const page = openList(options);
    armPageMorph();
    return page;
  }

  it('marks the image and the title of the Card that leads to the page being opened', () => {
    const page = start();

    leaveFor(page, 'https://aleromano.com/posts/second');

    expect(marked(page)).toEqual(['image: /second.webp', 'title: Second']);
  });

  it('falls back to the link just followed when the browser does not name the destination', () => {
    const page = start();

    page.click('.card:nth-child(1) a');
    leaveFor(page, null);

    expect(marked(page)).toEqual(['image: /first.webp', 'title: First']);
  });

  it('forgets the link once something that is not a link is clicked', () => {
    const page = start();
    page.click('.card:nth-child(1) a');

    page.click('.plain');
    leaveFor(page, null);

    expect(marked(page)).toEqual([]);
  });

  it('marks one Card at a time', () => {
    const page = start();
    leaveFor(page, 'https://aleromano.com/posts/first');

    leaveFor(page, 'https://aleromano.com/posts/second');

    expect(marked(page)).toEqual(['image: /second.webp', 'title: Second']);
  });

  it('marks nothing when no Card leads to the page, clearing earlier marks', () => {
    const page = start();
    leaveFor(page, 'https://aleromano.com/posts/first');

    leaveFor(page, 'https://aleromano.com/about');

    expect(marked(page)).toEqual([]);
  });

  it('does not mark a Card that is out of view', () => {
    const page = start();
    page.place('.card:nth-child(2)', { top: 900, bottom: 1300 });

    leaveFor(page, 'https://aleromano.com/posts/second');

    expect(marked(page)).toEqual([]);
  });

  it('leaves a navigation without a transition alone', () => {
    const page = start();

    page.window.fire('pageswap', { viewTransition: null, activation: { entry: { url: 'https://aleromano.com/posts/first' } } });

    expect(marked(page)).toEqual([]);
  });

  it('stays silent when the browser aborts the transition, as it does for a page that has none', async () => {
    const page = start();

    leaveFor(page, 'https://aleromano.com/rss.xml', aborted());
    await settled();

    expect(marked(page)).toEqual([]);
  });

  it('skips the transition towards a deck, which has none of its own', () => {
    const page = start();

    const leaving = leaveFor(page, 'https://aleromano.com/posts/first/present/');

    expect(leaving.viewTransition.skipTransition).toHaveBeenCalled();
    expect(marked(page)).toEqual([]);
  });

  it('skips the transition while motion is paused', () => {
    const page = start();
    page.root.setAttribute('data-motion-off', '');

    const leaving = leaveFor(page, 'https://aleromano.com/posts/first');

    expect(leaving.viewTransition.skipTransition).toHaveBeenCalled();
    expect(marked(page)).toEqual([]);
  });

  it('skips the transition for a visitor who asked for reduced motion', () => {
    const page = start({ reducedMotion: true });

    const leaving = leaveFor(page, 'https://aleromano.com/posts/first');

    expect(leaving.viewTransition.skipTransition).toHaveBeenCalled();
    expect(marked(page)).toEqual([]);
  });
});

describe('armPageMorph, when a page is shown', () => {
  afterEach(closePage);

  function start(options: PageOptions = {}): TestPage {
    const page = openList(options);
    armPageMorph();
    return page;
  }

  it('marks the Card of the post the visitor comes back from', () => {
    const page = start();

    arriveFrom(page, { browser: 'https://aleromano.com/posts/second' });

    expect(marked(page)).toEqual(['image: /second.webp', 'title: Second']);
  });

  it('reads the page it comes from in the referrer when the browser has no navigation record', () => {
    const page = start();

    arriveFrom(page, { referrer: 'https://aleromano.com/posts/first/' });

    expect(marked(page)).toEqual(['image: /first.webp', 'title: First']);
  });

  it('marks nothing when the visitor comes from a page no Card leads to, or from another site', () => {
    const page = start();

    arriveFrom(page, { browser: 'https://aleromano.com/about' });
    expect(marked(page)).toEqual([]);

    arriveFrom(page, { referrer: 'https://example.com/posts/first' });
    expect(marked(page)).toEqual([]);
  });

  it('does not mark a Card that is out of view', () => {
    const page = start();
    page.place('.card:nth-child(2)', { top: 900, bottom: 1300 });

    arriveFrom(page, { browser: 'https://aleromano.com/posts/second' });

    expect(marked(page)).toEqual([]);
  });

  it('keeps the marks while the page is being revealed and removes them afterwards', async () => {
    const page = start();

    const arriving = arriveFrom(page, { browser: 'https://aleromano.com/posts/first' });
    expect(marked(page)).toHaveLength(2);
    expect(arriving.viewTransition.skipTransition).not.toHaveBeenCalled();

    arriving.finish();
    await settled();
    expect(marked(page)).toEqual([]);
  });

  it('skips the transition while motion is paused, and marks nothing', () => {
    const page = start();
    page.root.setAttribute('data-motion-off', '');

    const arriving = arriveFrom(page, { browser: 'https://aleromano.com/posts/first' });

    expect(arriving.viewTransition.skipTransition).toHaveBeenCalled();
    expect(marked(page)).toEqual([]);
  });

  it('removes the marks at once when the page is shown without a transition', () => {
    const page = start();
    leaveFor(page, 'https://aleromano.com/posts/first');

    page.window.fire('pagereveal', { viewTransition: null });

    expect(marked(page)).toEqual([]);
  });

  it('tells the page it arrived through a transition, so its own intro stays out of the way', () => {
    const page = start();

    arriveFrom(page, { browser: 'https://aleromano.com/about' });

    expect(page.root.hasAttribute('data-arrived')).toBe(true);
  });

  it('says so with motion paused too, and not at all on a fresh load', () => {
    const paused = start();
    paused.root.setAttribute('data-motion-off', '');
    arriveFrom(paused, { browser: 'https://aleromano.com/about' });
    expect(paused.root.hasAttribute('data-arrived')).toBe(true);
    closePage();

    const fresh = start();
    fresh.window.fire('pagereveal', { viewTransition: null });
    expect(fresh.root.hasAttribute('data-arrived')).toBe(false);
  });

  it('stays silent when the browser aborts the transition', async () => {
    const page = start();

    arriveFrom(page, { browser: 'https://aleromano.com/posts/second' }, aborted());
    await settled();

    expect(marked(page)).toEqual([]);
  });
});

describe('the page-morph script for the page head', () => {
  afterEach(closePage);

  it('is text that arms the page by itself, with nothing from the module around it', () => {
    const page = openList();

    new Function(pageMorphScript())();
    leaveFor(page, 'https://aleromano.com/posts/second');
    expect(marked(page)).toEqual(['image: /second.webp', 'title: Second']);

    arriveFrom(page, { browser: 'https://aleromano.com/posts/first' });
    expect(marked(page)).toEqual(['image: /first.webp', 'title: First']);

    const towardsDeck = leaveFor(page, 'https://aleromano.com/posts/first/present/');
    expect(towardsDeck.viewTransition.skipTransition).toHaveBeenCalled();
  });

  it('cannot end the script element it is written into', () => {
    expect(pageMorphScript()).not.toContain('</script');
  });
});
