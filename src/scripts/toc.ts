export interface SectionPosition {
  id: string;
  top: number;
}

const LINE_BELOW_HEADER = 32;
const END_TOLERANCE = 2;

export function currentSection(sections: readonly SectionPosition[], line: number, atEnd: boolean): string {
  if (sections.length === 0) return '';
  if (atEnd) return sections[sections.length - 1].id;
  let current = '';
  for (const section of sections) {
    if (section.top <= line) current = section.id;
  }
  return current;
}

function sectionId(link: HTMLAnchorElement): string {
  return decodeURIComponent(link.hash.slice(1));
}

export function initToc(): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc] a')];
  if (links.length === 0) return;
  const header = document.querySelector<HTMLElement>('[data-header]');
  const headings = links
    .map((link) => document.getElementById(sectionId(link)))
    .filter((heading): heading is HTMLElement => heading !== null);

  const sync = (): void => {
    const root = document.documentElement;
    const line = (header?.offsetHeight ?? 0) + LINE_BELOW_HEADER;
    const atEnd = window.innerHeight + window.scrollY >= root.scrollHeight - END_TOLERANCE;
    const positions = headings
      .filter((heading) => heading.offsetParent !== null)
      .map((heading) => ({ id: heading.id, top: heading.getBoundingClientRect().top }));
    const current = currentSection(positions, line, atEnd);
    for (const link of links) {
      if (current !== '' && sectionId(link) === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };

  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  window.addEventListener('load', sync);
  sync();
}
