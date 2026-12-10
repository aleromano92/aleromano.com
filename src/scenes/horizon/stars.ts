import { between, type Random } from '../canvas';
import { starCount, type HorizonLayout } from './geometry';

export interface Star {
  x: number;
  y: number;
  radius: number;
  phase: number;
}

export function seedStars(layout: HorizonLayout, enabled: boolean, random: Random): Star[] {
  const count = enabled ? starCount(layout.width, layout.height) : 0;
  return Array.from({ length: count }, () => ({
    x: random() * layout.width,
    y: random() * layout.height * 0.9,
    radius: between(random, 0.4, 1.4),
    phase: between(random, 0, 6.28),
  }));
}

export function starAlpha(star: Star): number {
  return 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(star.phase));
}

export function starDots(stars: readonly Star[]): string {
  return stars
    .map(
      (star) =>
        `<circle cx="${star.x.toFixed(1)}" cy="${star.y.toFixed(1)}" r="${star.radius.toFixed(2)}" fill-opacity="${starAlpha(star).toFixed(2)}"/>`,
    )
    .join('');
}
