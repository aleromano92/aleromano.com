import { motion } from './motion';

const MORPH = 'data-morph';

export interface Box {
  top: number;
  bottom: number;
}

export function pagePath(address: string | null | undefined, base: string): string | null {
  if (!address) return null;
  try {
    const url = new URL(address, base);
    if (url.origin !== new URL(base).origin) return null;
    return url.pathname.replace(/\/+$/, '') || '/';
  } catch {
    return null;
  }
}

export function linkTo<Link extends { href: string }>(links: Iterable<Link>, path: string | null, base: string): Link | undefined {
  if (path === null) return undefined;
  for (const link of links) {
    if (pagePath(link.href, base) === path) return link;
  }
  return undefined;
}

export function inView(box: Box, viewportHeight: number): boolean {
  return box.bottom > 0 && box.top < viewportHeight;
}

function skip(transition: ViewTransition): void {
  transition.ready.catch(() => undefined);
  transition.skipTransition();
}

function clearMorph(): void {
  document.querySelectorAll(`[${MORPH}]`).forEach((part) => part.removeAttribute(MORPH));
}

function morphCardTo(destination: string | null): void {
  clearMorph();
  const links = document.querySelectorAll<HTMLAnchorElement>('.card .card-title a');
  const card = linkTo(links, destination, location.href)?.closest('.card');
  if (!card || !inView(card.getBoundingClientRect(), window.innerHeight)) return;
  card.querySelector('.card-img img')?.setAttribute(MORPH, 'image');
  card.querySelector('.card-title')?.setAttribute(MORPH, 'title');
}

export function initPageMorph(): void {
  let followed: string | null = null;

  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    followed = link instanceof HTMLAnchorElement ? link.href : null;
  });
  window.addEventListener('pageswap', (event) => {
    if (!event.viewTransition) return;
    if (!motion().allowed()) {
      skip(event.viewTransition);
      return;
    }
    morphCardTo(pagePath(event.activation?.entry.url ?? followed, location.href));
  });
  window.addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) {
      clearMorph();
      return;
    }
    if (!motion().allowed()) skip(event.viewTransition);
    event.viewTransition.finished.then(clearMorph, clearMorph);
  });
}
