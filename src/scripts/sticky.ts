export function trackTallSticky(): void {
  if (!('ResizeObserver' in window)) return;
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const column = entry.target as HTMLElement;
      column.style.setProperty('--self-h', `${column.offsetHeight}px`);
    }
  });
  for (const column of document.querySelectorAll('[data-tall-sticky]')) observer.observe(column);
}
