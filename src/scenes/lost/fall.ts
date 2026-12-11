const LONGEST_SPELLED = 30;
const FIRST_FALL_AFTER = 800;
const BETWEEN_FALLS = 70;

export interface StretchedLetter {
  letterSpacing: string;
  opacity: string;
  burn: string;
}

export function spelledAddress(address: string): string {
  return address.length > LONGEST_SPELLED ? `${address.slice(0, LONGEST_SPELLED - 1)}…` : address;
}

export function stretchedLetter(index: number, length: number): StretchedLetter {
  const along = index / Math.max(1, length - 1);
  return {
    letterSpacing: `${(along ** 2.4 * 0.9).toFixed(3)}em`,
    opacity: (1 - 0.82 * along ** 1.6).toFixed(3),
    burn: (along ** 1.4).toFixed(3),
  };
}

export function fallDelay(index: number, total: number): number {
  return FIRST_FALL_AFTER + (total - 1 - index) * BETWEEN_FALLS;
}
