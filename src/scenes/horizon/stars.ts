import { between, rgba, type Random } from '../canvas';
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

export function paintStars(sheet: HTMLCanvasElement, sky: HTMLElement, stars: readonly Star[], tone: string): void {
  const ctx = sheet.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, sheet.width, sheet.height);
  for (const star of stars) {
    ctx.fillStyle = rgba(tone, starAlpha(star));
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  sky.style.backgroundImage = stars.length > 0 ? `url(${sheet.toDataURL('image/png')})` : 'none';
}
