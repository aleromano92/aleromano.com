import { CALM_LOAD, fitCanvas, readToken, shedLoad } from '../canvas';
import { motion } from '../../scripts/motion';
import { onThemeChange } from '../../scripts/theme';
import { drawBand } from './band';
import { drawBeams, seedParticles, type Particle } from './beams';
import { horizonLayout, type HorizonLayout } from './geometry';
import { paintStars, seedStars } from './stars';
import { readTones, type HorizonTones } from './tones';

const BAND_PIXELS = 2_600_000;
const BEAM_PIXELS = 900_000;
const STAR_PIXELS = 1_500_000;
const MIN_PARTICLES = 90;
const LONGEST_FRAME = 0.05;

interface Surfaces {
  hero: HTMLElement;
  band: HTMLCanvasElement;
  beams: HTMLCanvasElement;
  sky: HTMLElement;
  portrait: HTMLElement;
  bandContext: CanvasRenderingContext2D;
  beamContext: CanvasRenderingContext2D;
  starSheet: HTMLCanvasElement;
}

function surfaces(hero: HTMLElement): Surfaces | null {
  const band = hero.querySelector<HTMLCanvasElement>('.hero-band');
  const beams = hero.querySelector<HTMLCanvasElement>('.hero-canvas');
  const sky = hero.querySelector<HTMLElement>('.hero-stars');
  const portrait = hero.querySelector<HTMLElement>('.hero-portrait');
  const bandContext = band?.getContext('2d');
  const beamContext = beams?.getContext('2d');
  if (!band || !beams || !sky || !portrait || !bandContext || !beamContext) return null;
  return { hero, band, beams, sky, portrait, bandContext, beamContext, starSheet: document.createElement('canvas') };
}

function measure(surface: Surfaces): { layout: HorizonLayout; bandScale: number } {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const box = surface.hero.getBoundingClientRect();
  const portrait = surface.portrait.getBoundingClientRect();
  const width = surface.hero.clientWidth;
  const height = surface.hero.clientHeight;
  const bandHeight = surface.beams.clientHeight;
  const bandScale = fitCanvas(surface.band, width, bandHeight, BAND_PIXELS);
  fitCanvas(surface.beams, width, bandHeight, BEAM_PIXELS);
  fitCanvas(surface.starSheet, width, height, STAR_PIXELS);
  const glowX = portrait.left - box.left + portrait.width * 0.52;
  return { layout: horizonLayout({ width, height, bandHeight, rem, glowX }), bandScale };
}

export function mountHorizon(hero: HTMLElement): void {
  const surface = surfaces(hero);
  if (!surface) {
    hero.setAttribute('data-flat', '');
    return;
  }
  const random = Math.random;
  let layout: HorizonLayout;
  let tones: HorizonTones;
  let particles: Particle[] = [];
  let load = CALM_LOAD;
  let frameRequest = 0;
  let lastFrame = 0;
  let cleared = true;
  let visible = true;

  const paint = (seconds: number): void => drawBeams(surface.beamContext, particles, seconds, layout, tones, random);

  const frame = (now: number): void => {
    const seconds = Math.min(LONGEST_FRAME, (now - lastFrame) / 1000);
    lastFrame = now;
    const guard = shedLoad({ load, count: particles.length }, seconds, MIN_PARTICLES);
    load = guard.load;
    particles.length = guard.count;
    paint(seconds);
    frameRequest = requestAnimationFrame(frame);
  };

  const start = (): void => {
    cancelAnimationFrame(frameRequest);
    if (!visible || document.hidden) return;
    if (motion().allowed()) {
      lastFrame = performance.now();
      frameRequest = requestAnimationFrame(frame);
    } else if (motion().reduced() || cleared) {
      paint(0);
    }
    cleared = false;
  };

  const rebuild = (): void => {
    const measured = measure(surface);
    layout = measured.layout;
    tones = readTones(readToken);
    cleared = true;
    particles = seedParticles(layout, tones, random);
    drawBand(surface.bandContext, layout, tones, measured.bandScale, random);
    paintStars(surface.starSheet, surface.sky, seedStars(layout, tones.stars, random), tones.star);
    hero.setAttribute('data-live', '');
    start();
  };

  rebuild();
  if (document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(rebuild);
  window.addEventListener('resize', rebuild);
  document.addEventListener('visibilitychange', start);
  motion().subscribe(start);
  onThemeChange(rebuild);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      start();
    }).observe(hero);
  }
}
