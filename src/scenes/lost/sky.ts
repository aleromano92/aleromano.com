import { between, clamp, rgba, type Random } from '../canvas';

export interface DriftingStar {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  speed: number;
  phase: number;
}

export interface SkySize {
  width: number;
  height: number;
  scale: number;
}

export interface LensedStar {
  angle: number;
  image: number;
  bend: number;
  alpha: number;
  smeared: boolean;
  echo: number;
  echoAlpha: number;
}

export interface HoleArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

const AREA_PER_STAR = 3200;
const MOST_NEAR_STARS = 260;
const MOST_FAR_STARS = 700;
const EINSTEIN_RING = 1.55;
const EDGE_FADE = 0.15;
const FULL_TURN = Math.PI * 2;

export function nearStarCount(width: number, height: number): number {
  return Math.min(MOST_NEAR_STARS, Math.round((width * height) / AREA_PER_STAR));
}

export function farStarCount(width: number, height: number): number {
  return Math.min(MOST_FAR_STARS, Math.round((width * height) / AREA_PER_STAR));
}

export function seedSky(width: number, height: number, random: Random): DriftingStar[] {
  return Array.from({ length: nearStarCount(width, height) }, () => ({
    x: random() * width,
    y: random() * height,
    radius: between(random, 0.5, 1.5),
    alpha: between(random, 0.25, 0.9),
    speed: between(random, 3, 11),
    phase: between(random, 0, 6.28),
  }));
}

function edgeFade(star: DriftingStar, size: SkySize): number {
  const across = clamp(Math.min(star.x, size.width - star.x) / (size.width * EDGE_FADE), 0, 1);
  const down = clamp(Math.min(star.y, size.height - star.y) / (size.height * EDGE_FADE), 0, 1);
  return across * down;
}

export function lensStar(star: DriftingStar, size: SkySize, time: number): LensedStar {
  const offsetX = star.x - size.width / 2;
  const offsetY = star.y - size.height / 2;
  const distance = Math.max(0.5, Math.hypot(offsetX, offsetY));
  const ring = EINSTEIN_RING * size.scale;
  const root = Math.sqrt(distance * distance + 4 * ring * ring);
  const ratio = distance / ring;
  const gain = clamp((ratio * ratio + 2) / (2 * ratio * Math.sqrt(ratio * ratio + 4)) + 0.5, 1, 5);
  const image = (distance + root) / 2;
  const bend = clamp(((star.radius * 0.35) / distance) * (image / distance) ** 2, 0.0004, 0.7);
  const twinkle = 0.7 + 0.3 * Math.sin(star.phase + time * 0.0012);
  const fade = edgeFade(star, size);
  const echo = (root - distance) / 2;
  return {
    angle: Math.atan2(offsetY, offsetX),
    image,
    bend,
    alpha: clamp(star.alpha * twinkle * Math.sqrt(gain), 0, 1) * fade,
    smeared: bend * image >= 1.5,
    echo: gain > 1.15 && echo > size.scale * 1.04 ? echo : 0,
    echoAlpha: clamp(star.alpha * (gain - 1), 0, 0.9) * fade,
  };
}

function strokeStar(context: CanvasRenderingContext2D, star: DriftingStar, size: SkySize, time: number, tone: string): void {
  const centreX = size.width / 2;
  const centreY = size.height / 2;
  const lensed = lensStar(star, size, time);
  context.strokeStyle = rgba(tone, lensed.alpha);
  context.lineWidth = star.radius * 1.3;
  context.beginPath();
  if (lensed.smeared) {
    context.arc(centreX, centreY, lensed.image, lensed.angle - lensed.bend, lensed.angle + lensed.bend);
  } else {
    const x = centreX + lensed.image * Math.cos(lensed.angle);
    const y = centreY + lensed.image * Math.sin(lensed.angle);
    context.moveTo(x, y);
    context.lineTo(x + 0.1, y);
  }
  context.stroke();
  if (lensed.echo === 0) return;
  context.strokeStyle = rgba(tone, lensed.echoAlpha);
  context.lineWidth = star.radius;
  context.beginPath();
  context.arc(centreX, centreY, lensed.echo, lensed.angle + Math.PI - lensed.bend, lensed.angle + Math.PI + lensed.bend);
  context.stroke();
}

export function driftStar(star: DriftingStar, seconds: number, size: SkySize, random: Random): void {
  star.x -= star.speed * seconds;
  if (star.x >= 0) return;
  star.x = size.width;
  star.y = random() * size.height;
}

export function drawSky(
  context: CanvasRenderingContext2D,
  stars: DriftingStar[],
  size: SkySize,
  clock: { time: number; seconds: number },
  tone: string,
  random: Random,
): void {
  context.clearRect(0, 0, size.width, size.height);
  context.lineCap = 'round';
  for (const star of stars) {
    driftStar(star, clock.seconds, size, random);
    strokeStar(context, star, size, clock.time, tone);
  }
}

export function farStarShare(x: number, y: number, hole: HoleArea): number {
  const inside = Math.max(Math.abs(x - hole.x) / (hole.width / 2), Math.abs(y - hole.y) / (hole.height / 2));
  return clamp((inside - 0.7) / 0.3, 0, 1);
}

export function paintFarStars(
  sheet: HTMLCanvasElement,
  area: { width: number; height: number; hole: HoleArea },
  tone: string,
  random: Random,
): string {
  const context = sheet.getContext('2d');
  if (!context) return '';
  for (let index = 0; index < farStarCount(area.width, area.height); index++) {
    const x = random() * area.width;
    const y = random() * area.height;
    const share = farStarShare(x, y, area.hole);
    if (share === 0) continue;
    context.fillStyle = rgba(tone, between(random, 0.2, 0.8) * share);
    context.beginPath();
    context.arc(x, y, between(random, 0.4, 1.1), 0, FULL_TURN);
    context.fill();
  }
  return `url(${sheet.toDataURL('image/png')})`;
}
