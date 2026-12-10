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

export function isDeck(path: string | null): boolean {
  return path !== null && path.endsWith('/present');
}

export function inView(box: Box, viewportHeight: number): boolean {
  return box.bottom > 0 && box.top < viewportHeight;
}

function clearMorph(): void {
  document.querySelectorAll('[data-morph]').forEach((part) => part.removeAttribute('data-morph'));
}

function morphCardOf(otherPage: string | null): void {
  clearMorph();
  const links = document.querySelectorAll<HTMLAnchorElement>('.card .card-title a');
  const card = linkTo(links, otherPage, location.href)?.closest('.card');
  if (!card || !inView(card.getBoundingClientRect(), window.innerHeight)) return;
  card.querySelector('.card-img img')?.setAttribute('data-morph', 'image');
  card.querySelector('.card-title')?.setAttribute('data-morph', 'title');
}

function motionIsOff(): boolean {
  return document.documentElement.hasAttribute('data-motion-off') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function quiet(transition: ViewTransition): void {
  const ignore = (): void => undefined;
  transition.ready.catch(ignore);
  transition.updateCallbackDone.catch(ignore);
  transition.finished.catch(ignore);
}

function skipTransition(transition: ViewTransition): void {
  quiet(transition);
  transition.skipTransition();
}

export function armPageMorph(): void {
  let followed: string | null = null;

  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null | undefined;
    followed = link ? link.href : null;
  });
  window.addEventListener('pageswap', (event) => {
    if (!event.viewTransition) return;
    const destination = pagePath(event.activation?.entry.url ?? followed, location.href);
    if (motionIsOff() || isDeck(destination)) {
      skipTransition(event.viewTransition);
      return;
    }
    quiet(event.viewTransition);
    morphCardOf(destination);
  });
  window.addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) {
      clearMorph();
      return;
    }
    document.documentElement.setAttribute('data-arrived', '');
    if (motionIsOff()) {
      skipTransition(event.viewTransition);
      return;
    }
    quiet(event.viewTransition);
    morphCardOf(pagePath(window.navigation?.activation?.from?.url ?? document.referrer, location.href));
    event.viewTransition.finished.then(clearMorph, clearMorph);
  });
}

const PARTS = [pagePath, linkTo, isDeck, inView, clearMorph, morphCardOf, motionIsOff, quiet, skipTransition, armPageMorph];

export function pageMorphScript(): string {
  return `(function(){${PARTS.join('\n')}\n${armPageMorph.name}();})();`;
}
