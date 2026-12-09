import { parseHTML } from 'linkedom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeZoomable } from './zoom';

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
