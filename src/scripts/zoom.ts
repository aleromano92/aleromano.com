function openZoom(dialog: HTMLDialogElement, trigger: HTMLElement): void {
  const image = dialog.querySelector<HTMLImageElement>('[data-zoom-img]');
  const caption = dialog.querySelector<HTMLElement>('[data-zoom-caption]');
  if (!image || !caption) return;
  image.src = trigger.dataset.zoom ?? '';
  image.alt = trigger.querySelector('img')?.alt ?? '';
  caption.textContent = trigger.dataset.caption ?? '';
  dialog.showModal();
}

export function makeZoomable(image: HTMLImageElement, label: string): void {
  if (image.closest('a, button')) return;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'zoom-btn';
  trigger.dataset.zoom = image.currentSrc || image.src;
  trigger.setAttribute('aria-label', image.alt ? `${label}: ${image.alt}` : label);
  image.replaceWith(trigger);
  trigger.append(image);
}

export function initZoom(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-zoomer]');
  if (!dialog) return;
  const prose = document.querySelector<HTMLElement>('[data-prose][data-enlarge]');
  if (prose) {
    const label = prose.dataset.enlarge ?? '';
    for (const image of prose.querySelectorAll('img')) makeZoomable(image, label);
  }
  document.addEventListener('click', (event) => {
    const trigger = (event.target as Element).closest<HTMLElement>('[data-zoom]');
    if (trigger) openZoom(dialog, trigger);
  });
}
