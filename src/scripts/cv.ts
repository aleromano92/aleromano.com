import { trackTallSticky } from './sticky';

export function initCv(): void {
  for (const button of document.querySelectorAll('[data-print]')) {
    button.addEventListener('click', () => window.print());
  }
  trackTallSticky();
}
