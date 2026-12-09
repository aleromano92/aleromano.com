import { afterEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, type TestPage } from '../mocks/page';
import { initBackLinks, pageBefore } from './back-link';

const POST = 'https://aleromano.com/posts/my-post';

function visited(urls: (string | null)[], at = urls.length - 1) {
  const entries = urls.map((url, index) => ({ url, index }));
  return { currentEntry: entries[at] ?? null, entries: () => entries };
}

describe('the page before this one', () => {
  it('is the path of the previous entry in the tab’s history', () => {
    expect(pageBefore(visited(['https://aleromano.com/', 'https://aleromano.com/blog/', POST]), POST)).toBe('/blog');
  });

  it('follows the current entry, not the last one', () => {
    expect(pageBefore(visited(['https://aleromano.com/blog', POST, 'https://aleromano.com/about'], 1), POST)).toBe('/blog');
  });

  it('is unknown on the first page of a tab, without a current entry and without the Navigation API', () => {
    expect(pageBefore(visited([POST]), POST)).toBeNull();
    expect(pageBefore({ currentEntry: null, entries: () => [] }, POST)).toBeNull();
    expect(pageBefore(undefined, POST)).toBeNull();
  });

  it('is unknown when the browser hides the previous address', () => {
    expect(pageBefore(visited([null, POST]), POST)).toBeNull();
  });
});

describe('initBackLinks', () => {
  afterEach(closePage);

  const PAGE = `
    <a class="link" data-back href="/blog"><svg class="arr-back"></svg>Blog</a>
    <a class="plain" href="/blog">Blog</a>`;

  function start(before: string[] | null): { page: TestPage; back: ReturnType<typeof vi.fn> } {
    const page = openPage(PAGE, { address: POST });
    const back = vi.fn();
    Object.assign(page.window, { history: { back }, navigation: before ? visited([...before, POST]) : undefined });
    initBackLinks();
    return { page, back };
  }

  it('goes back in history when the back link leads to the page the visitor came from', () => {
    const { page, back } = start(['https://aleromano.com/blog']);

    const click = page.click('[data-back]');

    expect(back).toHaveBeenCalledOnce();
    expect(click.defaultPrevented).toBe(true);
  });

  it('does the same for a click on the arrow inside the link', () => {
    const { page, back } = start(['https://aleromano.com/blog']);

    page.click('.arr-back');

    expect(back).toHaveBeenCalledOnce();
  });

  it('follows the link when the visitor came from another page', () => {
    const { page, back } = start(['https://aleromano.com/blog', 'https://aleromano.com/posts/tags/AI']);

    const click = page.click('[data-back]');

    expect(back).not.toHaveBeenCalled();
    expect(click.defaultPrevented).toBe(false);
  });

  it('follows the link on the first page of a tab and without the Navigation API', () => {
    const first = start([]);
    first.page.click('[data-back]');
    expect(first.back).not.toHaveBeenCalled();
    closePage();

    const old = start(null);
    old.page.click('[data-back]');
    expect(old.back).not.toHaveBeenCalled();
  });

  it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'])('leaves a click with %s to the browser', (key) => {
    const { page, back } = start(['https://aleromano.com/blog']);

    const click = page.click('[data-back]', { [key]: true });

    expect(back).not.toHaveBeenCalled();
    expect(click.defaultPrevented).toBe(false);
  });

  it('leaves alone a click something else already handled', () => {
    const { page, back } = start(['https://aleromano.com/blog']);
    page.one('[data-back]').addEventListener('click', (event) => event.preventDefault());

    page.click('[data-back]');

    expect(back).not.toHaveBeenCalled();
  });

  it('ignores other links and clicks on plain text', () => {
    const { page, back } = start(['https://aleromano.com/blog']);

    page.click('.plain');
    page.click(page.document.body);

    expect(back).not.toHaveBeenCalled();
  });
});
