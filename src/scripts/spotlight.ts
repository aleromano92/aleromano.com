export interface PointerPlace {
  clientX: number;
  clientY: number;
}

export interface Box {
  left: number;
  top: number;
}

export function spotlightPlace(pointer: PointerPlace, box: Box): { x: string; y: string } {
  return { x: `${Math.round(pointer.clientX - box.left)}px`, y: `${Math.round(pointer.clientY - box.top)}px` };
}

export function followPointer(card: HTMLElement): void {
  card.addEventListener('pointermove', (event) => {
    const place = spotlightPlace(event, card.getBoundingClientRect());
    card.style.setProperty('--mx', place.x);
    card.style.setProperty('--my', place.y);
  });
}

export function initCardSpotlight(): void {
  document.querySelectorAll<HTMLElement>('[data-spot]').forEach(followPointer);
}
