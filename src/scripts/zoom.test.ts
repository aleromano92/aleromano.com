import { parseHTML } from 'linkedom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage } from '../mocks/page';
import { initZoom, makeZoomable } from './zoom';

function page(html: string) {
  const { document } = parseHTML(`<main>${html}</main>`);
  vi.stubGlobal('document', document);
  return document;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('makeZoomable', () => {
  it('wraps an image in a button that opens it enlarged', () => {
    const document = page('<p><img src="/photo.webp" alt="My desk"></p>');
    makeZoomable(document.querySelector('img') as unknown as HTMLImageElement, 'Enlarge image');
    const trigger = document.querySelector('p > button.zoom-btn');
    expect(trigger?.getAttribute('type')).toBe('button');
    expect(trigger?.getAttribute('data-zoom')).toBe('/photo.webp');
    expect(trigger?.getAttribute('aria-label')).toBe('Enlarge image: My desk');
    expect(trigger?.querySelector('img')?.getAttribute('alt')).toBe('My desk');
  });

  it('names the button without a description when the image has none', () => {
    const document = page('<img src="/photo.webp" alt="">');
    makeZoomable(document.querySelector('img') as unknown as HTMLImageElement, 'Enlarge image');
    expect(document.querySelector('button')?.getAttribute('aria-label')).toBe('Enlarge image');
  });

  it('leaves an image that is already a link or a button alone', () => {
    const document = page('<a href="/there"><img src="/a.webp" alt="A"></a><button><img src="/b.webp" alt="B"></button>');
    for (const image of document.querySelectorAll('img')) {
      makeZoomable(image as unknown as HTMLImageElement, 'Enlarge image');
    }
    expect(document.querySelectorAll('.zoom-btn')).toHaveLength(0);
  });
});

describe('initZoom', () => {
  const PAGE = `
    <div data-prose data-enlarge="Enlarge image">
      <p><img src="/desk.webp" alt="My desk"></p>
      <a href="/elsewhere"><img src="/linked.webp" alt="Linked"></a>
    </div>
    <button class="zoom-btn" data-zoom="/summit-large.webp" data-caption="At the summit"><img src="/summit.webp" alt="The summit"></button>
    <dialog data-zoomer><img data-zoom-img alt=""><p data-zoom-caption></p></dialog>`;

  afterEach(closePage);

  const zoomed = (page: ReturnType<typeof openPage>) => ({
    open: page.one('[data-zoomer]').hasAttribute('open'),
    src: page.one('[data-zoom-img]').getAttribute('src'),
    alt: page.one('[data-zoom-img]').getAttribute('alt'),
    caption: page.one('[data-zoom-caption]').textContent,
  });

  it('makes the images of a post zoomable, except those that are already links', () => {
    const page = openPage(PAGE);

    initZoom();

    expect(page.document.querySelectorAll('[data-prose] .zoom-btn')).toHaveLength(1);
    expect(page.one('[data-prose] .zoom-btn').getAttribute('data-zoom')).toBe('/desk.webp');
    expect(page.document.querySelector('a .zoom-btn')).toBeNull();
  });

  it('opens the image that was clicked, enlarged, with its description and caption', () => {
    const page = openPage(PAGE);
    initZoom();

    page.click('[data-caption] img');
    expect(zoomed(page)).toEqual({ open: true, src: '/summit-large.webp', alt: 'The summit', caption: 'At the summit' });

    page.click('[data-prose] .zoom-btn');
    expect(zoomed(page)).toEqual({ open: true, src: '/desk.webp', alt: 'My desk', caption: '' });
  });

  it('ignores clicks on anything else', () => {
    const page = openPage(PAGE);
    initZoom();

    page.click('a img');

    expect(zoomed(page).open).toBe(false);
  });

  it('is optional: a page without the zoom dialog keeps its images as they are', () => {
    const page = openPage('<div data-prose data-enlarge="Enlarge image"><img src="/desk.webp" alt="My desk"></div>');

    initZoom();

    expect(page.document.querySelector('.zoom-btn')).toBeNull();
  });
});
