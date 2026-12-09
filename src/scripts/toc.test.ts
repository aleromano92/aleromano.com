import { afterEach, describe, expect, it } from 'vitest';
import { closePage, openPage, type TestPage } from '../mocks/page';
import { currentSection, initToc } from './toc';

const sections = [
  { id: 'one', top: -400 },
  { id: 'two', top: 60 },
  { id: 'three', top: 900 },
];

describe('currentSection', () => {
  it('is the last heading above the line under the header', () => {
    expect(currentSection(sections, 96, false)).toBe('two');
    expect(currentSection(sections, 40, false)).toBe('one');
  });

  it('counts a heading exactly on the line', () => {
    expect(currentSection(sections, 60, false)).toBe('two');
  });

  it('is empty before the first heading', () => {
    expect(currentSection([{ id: 'one', top: 500 }], 96, false)).toBe('');
  });

  it('is the last section when the page is scrolled to its end', () => {
    expect(currentSection(sections, 96, true)).toBe('three');
  });

  it('is empty when the post has no sections', () => {
    expect(currentSection([], 96, true)).toBe('');
  });
});

describe('initToc', () => {
  const PAGE = `
    <header data-header></header>
    <nav data-toc><a href="#one">One</a><a href="#tw%C3%B2">Two</a><a href="#removed">Removed</a></nav>
    <h2 id="one">One</h2>
    <h2 id="twò">Two</h2>`;

  afterEach(closePage);

  function start(headerHeight = 64): TestPage {
    const page = openPage(PAGE);
    Object.defineProperty(page.one('[data-header]'), 'offsetHeight', { configurable: true, value: headerHeight });
    Object.defineProperty(page.root, 'scrollHeight', { configurable: true, value: 3000 });
    for (const heading of page.document.querySelectorAll('h2')) {
      Object.defineProperty(heading, 'offsetParent', { configurable: true, value: page.document.body });
    }
    return page;
  }

  function scrollTo(page: TestPage, tops: { one: number; two: number }, scrollY = 0): void {
    page.place('#one', { top: tops.one });
    page.place('#twò', { top: tops.two });
    page.window.scrollY = scrollY;
    page.window.fire('scroll');
  }

  const current = (page: TestPage) =>
    [...page.document.querySelectorAll('[data-toc] a')]
      .filter((link) => link.getAttribute('aria-current') === 'location')
      .map((link) => link.textContent);

  it('marks no entry while the first section is still below the header line', () => {
    const page = start();
    page.place('#one', { top: 400 });
    page.place('#twò', { top: 900 });

    initToc();

    expect(current(page)).toEqual([]);
  });

  it('marks the entry of the section being read, on load and as the page scrolls', () => {
    const page = start();
    page.place('#one', { top: 96 });
    page.place('#twò', { top: 900 });
    initToc();
    expect(current(page)).toEqual(['One']);

    scrollTo(page, { one: -500, two: 90 });
    expect(current(page)).toEqual(['Two']);

    scrollTo(page, { one: 97, two: 600 });
    expect(current(page)).toEqual([]);
  });

  it('marks the last entry at the end of the page, even if its heading never reached the line', () => {
    const page = start();
    initToc();

    scrollTo(page, { one: -300, two: 400 }, 2198);

    expect(current(page)).toEqual(['Two']);
  });

  it('follows the header height and re-reads positions when the window is resized', () => {
    const page = start(0);
    page.place('#one', { top: 40 });
    page.place('#twò', { top: 900 });
    initToc();
    expect(current(page)).toEqual([]);

    page.place('#one', { top: 30 });
    page.window.fire('resize');
    expect(current(page)).toEqual(['One']);
  });

  it('skips a heading that is not displayed', () => {
    const page = start();
    Object.defineProperty(page.one('#twò'), 'offsetParent', { configurable: true, value: null });
    initToc();

    scrollTo(page, { one: -500, two: 90 });

    expect(current(page)).toEqual(['One']);
  });

  it('is optional: a page without a table of contents is left alone', () => {
    const page = openPage('<h2 id="one">One</h2>');

    initToc();
    page.window.fire('scroll');

    expect(page.document.querySelector('[aria-current]')).toBeNull();
  });
});
