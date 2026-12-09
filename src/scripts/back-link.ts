import { pagePath } from './page-morph';

interface VisitedPage {
  url: string | null;
  index: number;
}

export interface VisitedPages {
  currentEntry: VisitedPage | null;
  entries(): VisitedPage[];
}

export function pageBefore(visited: VisitedPages | undefined, base: string): string | null {
  const current = visited?.currentEntry;
  if (!visited || !current || current.index < 1) return null;
  return pagePath(visited.entries()[current.index - 1]?.url, base);
}

function opensElsewhere(event: MouseEvent): boolean {
  return event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

export function initBackLinks(): void {
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-back]') : null;
    if (!link || opensElsewhere(event)) return;
    const destination = pagePath(link.href, location.href);
    if (destination === null || destination !== pageBefore(window.navigation, location.href)) return;
    event.preventDefault();
    window.history.back();
  });
}
