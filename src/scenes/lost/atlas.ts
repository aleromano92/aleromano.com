export interface Shelves {
  size: number;
  x: number;
  y: number;
  tallest: number;
}

export interface Slot {
  x: number;
  y: number;
}

const GUTTER = 2;

export function emptyShelves(size: number): Shelves {
  return { size, x: GUTTER, y: GUTTER, tallest: 0 };
}

export function shelve(shelves: Shelves, width: number, height: number): Slot | null {
  if (width + 2 * GUTTER > shelves.size) return null;
  if (shelves.x + width + GUTTER > shelves.size) {
    shelves.x = GUTTER;
    shelves.y += shelves.tallest + GUTTER;
    shelves.tallest = 0;
  }
  if (shelves.y + height + GUTTER > shelves.size) return null;
  const slot = { x: shelves.x, y: shelves.y };
  shelves.x += width + GUTTER;
  shelves.tallest = Math.max(shelves.tallest, height);
  return slot;
}

export function wordSpans(text: string): [number, number][] {
  return [...text.matchAll(/\S+/g)].map((match) => [match.index, match.index + match[0].length]);
}

export function cased(text: string, transform: string): string {
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  if (transform === 'capitalize') return text.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
  return text;
}

export function localReference(paint: string): string {
  return paint.replace(/url\((["']?)[^)"']*#([^)"']+)\1\)/g, 'url(#$2)');
}
