import { describe, expect, it } from 'vitest';
import { isExternalLink, proseLanguage, rehypeProse, type ProseNode } from './prose';

const element = (tagName: string, properties: Record<string, unknown> = {}, children: ProseNode[] = []): ProseNode => ({
  type: 'element',
  tagName,
  properties,
  children,
});
const text = (value: string): ProseNode => ({ type: 'text', value }) as ProseNode;
const root = (...children: ProseNode[]): ProseNode => ({ type: 'root', children });
const run = (tree: ProseNode, path = '/site/src/content/blog/en/post.md') => {
  rehypeProse()(tree, { path });
  return tree;
};

describe('isExternalLink', () => {
  it.each([
    ['https://example.com/page', true],
    ['http://example.com', true],
    ['HTTPS://EXAMPLE.COM', true],
    ['https://aleromano.com/posts/a', false],
    ['https://www.aleromano.com/', false],
    ['/blog', false],
    ['#section', false],
    ['mailto:someone@example.com', false],
    ['https://', false],
    [undefined, false],
  ])('%s -> %s', (href, expected) => {
    expect(isExternalLink(href)).toBe(expected);
  });
});

describe('proseLanguage', () => {
  it('reads the language from the content folder', () => {
    expect(proseLanguage({ path: '/site/src/content/blog/it/post.md' })).toBe('it');
    expect(proseLanguage({ path: '/site/src/content/blog/en/post.md' })).toBe('en');
    expect(proseLanguage({ path: 'C:\\site\\blog\\it\\post.md' })).toBe('it');
    expect(proseLanguage(undefined)).toBe('en');
  });
});

describe('rehypeProse', () => {
  it('marks a link that leaves the site', () => {
    const link = element('a', { href: 'https://example.com' }, [text('there')]);
    run(root(element('p', {}, [link])));
    expect(link.properties).toEqual({
      href: 'https://example.com',
      target: '_blank',
      rel: ['noopener', 'noreferrer'],
      className: ['ext'],
    });
  });

  it('keeps the classes a link already has', () => {
    const link = element('a', { href: 'https://example.com', className: ['button', 'ext'] });
    const other = element('a', { href: 'https://example.com', class: 'one two' });
    run(root(link, other));
    expect(link.properties?.className).toEqual(['button', 'ext']);
    expect(other.properties?.className).toEqual(['one', 'two', 'ext']);
    expect(other.properties?.class).toBeUndefined();
  });

  it('leaves links inside the site alone', () => {
    const link = element('a', { href: '/posts/another' });
    const absolute = element('a', { href: 'https://aleromano.com/about' });
    run(root(link, absolute));
    expect(link.properties).toEqual({ href: '/posts/another' });
    expect(absolute.properties).toEqual({ href: 'https://aleromano.com/about' });
  });

  it('opens a linked image in a new tab without the arrow', () => {
    const link = element('a', { href: 'https://example.com' }, [element('span', {}, [element('img', { src: 'a.png' })])]);
    run(root(link));
    expect(link.properties?.target).toBe('_blank');
    expect(link.properties?.className).toBeUndefined();
  });

  it('makes a code block a labelled, focusable region', () => {
    const pre = element('pre', { dataLanguage: 'ts' });
    run(root(pre));
    expect(pre.properties).toMatchObject({ tabIndex: 0, role: 'region', ariaLabel: 'Code sample (ts)' });
  });

  it('does not name a plain text block after its language', () => {
    const plain = element('pre', { dataLanguage: 'plaintext' });
    const bare = element('pre');
    run(root(plain, bare));
    expect(plain.properties?.ariaLabel).toBe('Code sample');
    expect(bare.properties?.ariaLabel).toBe('Code sample');
  });

  it('labels code in the language of the post', () => {
    const pre = element('pre', { 'data-language': 'bash' });
    run(root(pre), '/site/src/content/blog/it/post.md');
    expect(pre.properties?.ariaLabel).toBe('Esempio di codice (bash)');
  });

  it('lets the keyboard scroll a wide table', () => {
    const table = element('table');
    run(root(element('div', {}, [table])));
    expect(table.properties?.tabIndex).toBe(0);
  });

  it('ignores text and nodes without properties', () => {
    const tree = root(text('plain'), { type: 'element', tagName: 'a' });
    expect(() => run(tree)).not.toThrow();
  });
});
