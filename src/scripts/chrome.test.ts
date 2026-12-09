import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, type PageOptions, type TestPage } from '../mocks/page';

const BODY = `
  <a href="#content" data-skip>Skip to content</a>
  <header data-header data-scene>
    <button class="menu-btn" aria-expanded="false" data-label-open="Close" data-label-closed="Menu">Menu</button>
    <nav id="site-menu"><a href="/it" data-language="it">IT</a></nav>
    <button data-toggle-motion aria-pressed="false">Pause</button>
    <button data-toggle-theme>Theme</button>
  </header>
  <main id="content" tabindex="-1"><p class="outside">Text</p></main>
  <dialog open><div class="inside"><button data-close>Close</button></div></dialog>
  <footer><a href="/notice" data-open-notice>Cookie Policy</a></footer>
  <div data-notice data-auto hidden><button data-close>Close</button></div>`;

const NOTICE_DISMISSED = { 'not-a-cookie-banner-dismissed': 'true' };

async function start(options: PageOptions = {}, body = BODY): Promise<TestPage> {
  const page = openPage(body, options);
  const { initChrome } = await import('./chrome');
  initChrome();
  return page;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
});

afterEach(closePage);

describe('the menu', () => {
  const state = (page: TestPage) => ({
    open: page.one('#site-menu').hasAttribute('data-open'),
    pageMarked: page.root.hasAttribute('data-menu-open'),
    expanded: page.one('.menu-btn').getAttribute('aria-expanded'),
    label: page.one('.menu-btn').textContent,
  });

  it('opens and closes from its button, which names what it will do next', async () => {
    const page = await start();

    page.click('.menu-btn');
    expect(state(page)).toEqual({ open: true, pageMarked: true, expanded: 'true', label: 'Close' });

    page.click('.menu-btn');
    expect(state(page)).toEqual({ open: false, pageMarked: false, expanded: 'false', label: 'Menu' });
  });

  it('closes on a click outside the header, not on one inside it', async () => {
    const page = await start();
    page.click('.menu-btn');

    page.click('[data-toggle-motion]');
    expect(state(page).open).toBe(true);

    page.click('.outside');
    expect(state(page).open).toBe(false);
  });

  it('closes on Escape and returns focus to its button', async () => {
    const page = await start();
    page.click('.menu-btn');

    page.press('Escape');

    expect(state(page).open).toBe(false);
    expect(page.focused()).toBe(page.one('.menu-btn'));
  });

  it('ignores other keys, and Escape while it is closed', async () => {
    const page = await start();
    page.press('Escape');
    expect(page.focused()).toBeNull();

    page.click('.menu-btn');
    page.press('Enter');
    expect(state(page).open).toBe(true);
  });
});

describe('the Theme toggle', () => {
  it('switches Theme, remembers the choice and tells the page', async () => {
    const page = await start();
    let told = 0;
    page.document.addEventListener('themechange', () => {
      told += 1;
    });

    page.click('[data-toggle-theme]');
    expect(page.root.getAttribute('data-theme')).toBe('dark');
    expect(page.stored.get('theme')).toBe('dark');

    page.click('[data-toggle-theme]');
    expect(page.root.getAttribute('data-theme')).toBe('light');
    expect(page.stored.get('theme')).toBe('light');
    expect(told).toBe(2);
  });

  function animatingBrowser(page: TestPage) {
    let finish = (): void => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return { finished };
    });
    Object.assign(page.document, { startViewTransition });
    return { startViewTransition, finish };
  }

  it('reveals the new Theme from the middle of the button when the browser can animate it', async () => {
    const page = await start();
    const browser = animatingBrowser(page);
    page.place('[data-toggle-theme]', { left: 100, top: 20, width: 40, height: 30 });

    page.click('[data-toggle-theme]');

    expect(page.root.getAttribute('data-theme')).toBe('dark');
    expect(page.root.getAttribute('data-vt')).toBe('theme');
    expect(page.root.getAttribute('style')).toContain('--vx:120px');
    expect(page.root.getAttribute('style')).toContain('--vy:35px');

    browser.finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(page.root.hasAttribute('data-vt')).toBe(false);
  });

  it('switches at once, without the reveal, while motion is paused', async () => {
    const page = await start({ stored: { motion: 'off' } });
    const browser = animatingBrowser(page);

    page.click('[data-toggle-theme]');

    expect(page.root.getAttribute('data-theme')).toBe('dark');
    expect(browser.startViewTransition).not.toHaveBeenCalled();
    expect(page.root.hasAttribute('data-vt')).toBe(false);
  });
});

describe('the motion toggle', () => {
  it('pauses and resumes motion, and shows which of the two is on', async () => {
    const page = await start();
    const toggle = page.one('[data-toggle-motion]');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');

    page.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(page.root.hasAttribute('data-motion-off')).toBe(true);
    expect(page.stored.get('motion')).toBe('off');

    page.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(page.root.hasAttribute('data-motion-off')).toBe(false);
    expect(page.stored.get('motion')).toBe('on');
  });

  it('starts pressed when motion was paused on an earlier visit', async () => {
    const page = await start({ stored: { motion: 'off' } });

    expect(page.one('[data-toggle-motion]').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('the notice', () => {
  const shown = (page: TestPage) => !page.one('[data-notice]').hasAttribute('hidden');

  it('appears by itself a moment after a first visit, without taking focus', async () => {
    const page = await start();
    expect(shown(page)).toBe(false);

    vi.advanceTimersByTime(999);
    expect(shown(page)).toBe(false);

    vi.advanceTimersByTime(1);
    expect(shown(page)).toBe(true);
    expect(page.focused()).toBeNull();
  });

  it('stays away once it has been dismissed', async () => {
    const page = await start({ stored: NOTICE_DISMISSED });

    vi.advanceTimersByTime(5000);

    expect(shown(page)).toBe(false);
  });

  it('does not appear by itself on a page that only links to it', async () => {
    const page = await start({}, BODY.replace(' data-auto', ''));

    vi.advanceTimersByTime(5000);

    expect(shown(page)).toBe(false);
  });

  it('remembers a dismissal', async () => {
    const page = await start();
    vi.advanceTimersByTime(1000);

    page.click('[data-notice] [data-close]');

    expect(shown(page)).toBe(false);
    expect(page.stored.get('not-a-cookie-banner-dismissed')).toBe('true');
  });

  it('opens from the footer link with focus on its close button, and gives focus back when closed', async () => {
    const page = await start({ stored: NOTICE_DISMISSED });

    const click = page.click('[data-open-notice]');
    expect(click.defaultPrevented).toBe(true);
    expect(shown(page)).toBe(true);
    expect(page.focused()).toBe(page.one('[data-notice] [data-close]'));

    page.press('Escape');
    expect(shown(page)).toBe(false);
    expect(page.focused()).toBe(page.one('[data-open-notice]'));
  });

  it('leaves Escape to the menu while the menu is open, so one press closes one thing', async () => {
    const page = await start({ stored: NOTICE_DISMISSED });
    page.click('[data-open-notice]');
    page.click('.menu-btn');

    page.press('Escape');
    expect(page.one('#site-menu').hasAttribute('data-open')).toBe(false);
    expect(shown(page)).toBe(true);

    page.press('Escape');
    expect(shown(page)).toBe(false);
  });

  it('is optional: a page without it works', async () => {
    const page = await start({}, '<button class="menu-btn"></button><nav id="site-menu"></nav>');

    page.press('Escape');

    expect(page.focused()).toBeNull();
  });
});

describe('dialogs', () => {
  const open = (page: TestPage) => page.one('dialog').hasAttribute('open');

  it('close from a control marked as their close button', async () => {
    const page = await start();

    page.click('dialog [data-close]');

    expect(open(page)).toBe(false);
  });

  it('close on a click on the backdrop, not on a click inside the box', async () => {
    const page = await start();
    page.place('dialog', { left: 100, top: 100, right: 500, bottom: 400 });

    page.click('dialog', { clientX: 300, clientY: 200 });
    expect(open(page)).toBe(true);

    for (const outside of [
      { clientX: 50, clientY: 200 },
      { clientX: 600, clientY: 200 },
      { clientX: 300, clientY: 50 },
      { clientX: 300, clientY: 450 },
    ]) {
      page.one('dialog').setAttribute('open', '');
      page.click('dialog', outside);
      expect(open(page)).toBe(false);
    }
  });

  it('stay open on a click on their content', async () => {
    const page = await start();

    page.click('.inside');

    expect(open(page)).toBe(true);
  });
});

describe('the header', () => {
  const over = (page: TestPage) => page.one('[data-header]').hasAttribute('data-over');

  it('is marked as lying over the Scene only at the top of the page', async () => {
    const page = await start();
    expect(over(page)).toBe(true);

    page.window.scrollY = 8;
    page.window.fire('scroll');
    expect(over(page)).toBe(false);

    page.window.scrollY = 7;
    page.window.fire('resize');
    expect(over(page)).toBe(true);
  });

  it('is never marked on a page without a Scene under it', async () => {
    const page = await start({}, '<header data-header></header>');

    expect(over(page)).toBe(false);
  });
});

describe('small conveniences', () => {
  it('remembers the language a visitor picks', async () => {
    const page = await start();

    page.click('[data-language]');

    expect(page.stored.get('preferred-language')).toBe('it');
  });

  it('moves focus to the content from the skip link', async () => {
    const page = await start();

    const click = page.click('[data-skip]');

    expect(click.defaultPrevented).toBe(true);
    expect(page.focused()).toBe(page.one('#content'));
  });

  it('leaves the skip link alone when the page has no content landmark', async () => {
    const page = await start({}, '<a href="#content" data-skip>Skip</a>');

    const click = page.click('[data-skip]');

    expect(click.defaultPrevented).toBe(false);
    expect(page.focused()).toBeNull();
  });
});
