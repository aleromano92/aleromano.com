import { oneAtATime, readToken, sheetFor, whenPainted } from '../canvas';
import { motion } from '../../scripts/motion';
import { onThemeChange } from '../../scripts/theme';
import { horizonLayout } from './geometry';
import { paceOf, type Blueprint, type Order, type Pace } from './painter';
import { seedStars, starDots } from './stars';
import { readTones } from './tones';

const BAND_PIXELS = 2_600_000;
const BEAM_PIXELS = 900_000;

interface Stage {
  hero: HTMLElement;
  band: HTMLCanvasElement;
  beams: HTMLCanvasElement;
  sky: SVGSVGElement;
  portrait: HTMLElement;
}

function findStage(hero: HTMLElement): Stage | null {
  const band = hero.querySelector<HTMLCanvasElement>('.hero-band');
  const beams = hero.querySelector<HTMLCanvasElement>('.hero-canvas');
  const sky = hero.querySelector<SVGSVGElement>('.hero-stars');
  const portrait = hero.querySelector<HTMLElement>('.hero-portrait');
  if (!band || !beams || !sky || !portrait) return null;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
  return { hero, band, beams, sky, portrait };
}

function blueprintOf(stage: Stage): Blueprint {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const box = stage.hero.getBoundingClientRect();
  const portrait = stage.portrait.getBoundingClientRect();
  const width = stage.hero.clientWidth;
  const height = stage.hero.clientHeight;
  const bandHeight = stage.beams.clientHeight;
  const ratio = window.devicePixelRatio;
  const glowX = portrait.left - box.left + portrait.width * 0.52;
  return {
    layout: horizonLayout({ width, height, bandHeight, rem, glowX }),
    tones: readTones(readToken),
    band: sheetFor(width, bandHeight, BAND_PIXELS, ratio),
    beams: sheetFor(width, bandHeight, BEAM_PIXELS, ratio),
  };
}

function scatterStars(sky: SVGSVGElement, { layout, tones }: Blueprint): void {
  sky.setAttribute('viewBox', `0 0 ${layout.width} ${layout.height}`);
  sky.innerHTML = starDots(seedStars(layout, tones.stars, Math.random));
}

export function mountHorizon(hero: HTMLElement): void {
  const stage = findStage(hero);
  if (!stage) return;
  let visible = true;
  let begun = false;
  const painter = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const send = (order: Order, handedOver: Transferable[] = []): void => painter.postMessage(order, handedOver);
  const pace = (): Pace =>
    paceOf({ visible, hidden: document.hidden, allowed: motion().allowed(), reduced: motion().reduced() });
  const keepPace = (): void => send({ kind: 'pace', pace: pace() });
  const builds = oneAtATime(() => {
    const blueprint = blueprintOf(stage);
    scatterStars(stage.sky, blueprint);
    send({ kind: 'build', blueprint, pace: pace() });
  });

  const canvases = {
    band: stage.band.transferControlToOffscreen(),
    beams: stage.beams.transferControlToOffscreen(),
  };
  send({ kind: 'canvases', ...canvases }, [canvases.band, canvases.beams]);
  painter.addEventListener('message', () => {
    hero.setAttribute('data-live', '');
    builds.done();
  });

  const rebuild = (): void => {
    if (begun) builds.ask();
  };
  whenPainted(stage.portrait.querySelector('img'), () => {
    begun = true;
    builds.ask();
  });
  if (document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(rebuild);
  window.addEventListener('resize', rebuild);
  onThemeChange(rebuild);
  document.addEventListener('visibilitychange', keepPace);
  motion().subscribe(keepPace);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      keepPace();
    }).observe(hero);
  }
}
