import { CALM_LOAD, fitCanvas, readToken, shedLoad } from '../canvas';
import type { Point } from '../gargantua';
import { motion } from '../../scripts/motion';
import { onThemeChange } from '../../scripts/theme';
import { fallDelay, fallPose, fallProgress, fallTurn, spelledAddress, stretchedLetter, type FallStart } from './fall';
import { drawFlow, flowCount, spawnFlow, type FlowParticle, type FlowTones } from './flow';
import { flowLines, type FlowLine } from './lines';
import { streaksFor } from './pull';
import { createSwallow } from './swallow';
import { drawSky, paintFarStars, seedSky, type DriftingStar, type HoleArea, type SkySize } from './sky';

const SKY_PIXELS = 700_000;
const FLOW_PIXELS = 700_000;
const FAR_PIXELS = 1_600_000;
const LIGHT_DEVICES = '(max-width: 58rem), (pointer: coarse)';
const LIGHT_BUDGET = 0.5;
const TILT = (-10 * Math.PI) / 180;
const HOLE_SHARE_OF_STAGE = 10.6 / 84;
const MIN_PARTICLES = 90;
const STAR_SHARE_KEPT = 0.8;
const LONGEST_FRAME = 0.05;
const STILL_FRAME = 0.016;
const LONGEST_PULL_STEP = 1;

interface Surfaces {
  section: HTMLElement;
  stage: HTMLElement;
  far: HTMLElement;
  code: HTMLElement;
  record: HTMLElement;
  sky: HTMLCanvasElement;
  flow: HTMLCanvasElement;
  skyContext: CanvasRenderingContext2D;
  flowContext: CanvasRenderingContext2D;
  farSheet: HTMLCanvasElement;
}

interface LostLayout {
  key: string;
  width: number;
  height: number;
  stageWidth: number;
  stageHeight: number;
  scale: number;
  sky: SkySize;
  hole: HoleArea;
}

interface FallingLetter {
  element: HTMLElement;
  start: FallStart;
  lastX: number;
  lastY: number;
}

function surfaces(section: HTMLElement): Surfaces | null {
  const stage = section.querySelector<HTMLElement>('.lost-stage');
  const far = section.querySelector<HTMLElement>('.lost-far');
  const code = section.querySelector<HTMLElement>('.lost-code');
  const record = section.querySelector<HTMLElement>('[data-stretch]');
  const sky = section.querySelector<HTMLCanvasElement>('.lost-sky');
  const flow = section.querySelector<HTMLCanvasElement>('.lost-flow');
  const skyContext = sky?.getContext('2d');
  const flowContext = flow?.getContext('2d');
  if (!stage || !far || !code || !record || !sky || !flow || !skyContext || !flowContext) return null;
  const farSheet = document.createElement('canvas');
  return { section, stage, far, code, record, sky, flow, skyContext, flowContext, farSheet };
}

function measure(surface: Surfaces): LostLayout | null {
  const box = surface.section.getBoundingClientRect();
  const stage = surface.stage.getBoundingClientRect();
  const width = surface.section.clientWidth;
  const height = surface.section.clientHeight;
  if (!width || !stage.width) return null;
  const scale = stage.width * HOLE_SHARE_OF_STAGE;
  const sky = { width: surface.sky.clientWidth, height: surface.sky.clientHeight, scale };
  return {
    key: [width, height, stage.width, stage.height, sky.width, sky.height].join('x'),
    width,
    height,
    stageWidth: stage.width,
    stageHeight: stage.height,
    scale,
    sky,
    hole: {
      x: stage.left - box.left + stage.width / 2,
      y: stage.top - box.top + stage.height / 2,
      width: sky.width,
      height: sky.height,
    },
  };
}

function fitSurfaces(surface: Surfaces, layout: LostLayout, budget: number): void {
  fitCanvas(surface.sky, layout.sky.width, layout.sky.height, SKY_PIXELS * budget);
  fitCanvas(surface.flow, layout.stageWidth, layout.stageHeight, FLOW_PIXELS * budget);
  fitCanvas(surface.farSheet, layout.width, layout.height, FAR_PIXELS * budget);
  surface.flowContext.translate(layout.stageWidth / 2, layout.stageHeight / 2);
  surface.flowContext.rotate(TILT);
  surface.flowContext.translate(-layout.stageWidth / 2, -layout.stageHeight / 2);
}

function letterSpans(target: HTMLElement, text: string): HTMLElement[] {
  target.textContent = '';
  return [...text].map((character) => {
    const span = document.createElement('span');
    span.textContent = character;
    target.append(span);
    return span;
  });
}

function stretchRecord(record: HTMLElement, address: string): void {
  letterSpans(record, address).forEach((span, index, spans) => {
    const letter = stretchedLetter(index, spans.length);
    span.style.letterSpacing = letter.letterSpacing;
    span.style.opacity = letter.opacity;
    span.style.setProperty('--fall', letter.burn);
  });
}

function spellAddress(surface: Surfaces, address: string): FallingLetter[] {
  const stage = surface.stage.getBoundingClientRect();
  const centreX = stage.left + stage.width / 2;
  const centreY = stage.top + stage.height / 2;
  return letterSpans(surface.code, spelledAddress(address)).map((element, index, spans) => {
    const box = element.getBoundingClientRect();
    const x = box.left + box.width / 2 - centreX;
    const y = box.top + box.height / 2 - centreY;
    return { element, start: { x, y, delay: fallDelay(index, spans.length) }, lastX: x, lastY: y };
  });
}

function moveLetter(letter: FallingLetter, progress: number, scale: number): void {
  const pose = fallPose(letter.start, progress, scale);
  const heading = Math.atan2(pose.y - letter.lastY, pose.x - letter.lastX) * fallTurn(progress);
  const shift = `translate(${(pose.x - letter.start.x).toFixed(1)}px,${(pose.y - letter.start.y).toFixed(1)}px)`;
  letter.lastX = pose.x;
  letter.lastY = pose.y;
  letter.element.style.transform = `${shift} rotate(${heading.toFixed(3)}rad) scale(${pose.stretch.toFixed(3)},${pose.squash.toFixed(3)})`;
  letter.element.style.opacity = pose.opacity.toFixed(3);
  letter.element.style.setProperty('--fall', pose.burn.toFixed(3));
}

export function mountLost(section: HTMLElement): void {
  const surface = surfaces(section);
  if (!surface) return;
  const address = surface.record.textContent ?? '';
  const random = Math.random;
  let layout: LostLayout | null = null;
  let builtFor = '';
  let tones: FlowTones = ['', '', ''];
  let starTone = '';
  let lines: FlowLine[] = [];
  let particles: FlowParticle[] = [];
  let stars: DriftingStar[] = [];
  let letters: FallingLetter[] = [];
  let swallowed = false;
  let fallStarted = 0;
  let load = CALM_LOAD;
  let frameRequest = 0;
  let lastFrame = 0;
  const light = window.matchMedia(LIGHT_DEVICES).matches;
  const swallow = createSwallow(section, surface.stage, light);

  const paint = (time: number, skySeconds: number, flowSeconds: number): void => {
    if (!layout) return;
    const scale = layout.scale;
    drawSky(surface.skyContext, stars, layout.sky, { time, seconds: skySeconds }, starTone, random);
    drawFlow(surface.flowContext, particles, flowSeconds, () => spawnFlow(lines, scale, tones, random, false));
  };

  const advanceFall = (now: number): void => {
    if (swallowed || !layout) return;
    let pending = false;
    for (const letter of letters) {
      const progress = fallProgress(now - fallStarted, letter.start.delay);
      if (progress < 1) pending = true;
      if (progress > 0) moveLetter(letter, progress, layout.scale);
    }
    if (pending) return;
    swallowed = true;
    surface.code.setAttribute('data-done', '');
    section.setAttribute('data-swallowed', '');
  };

  const frame = (now: number): void => {
    const passed = (now - lastFrame) / 1000;
    const seconds = Math.min(LONGEST_FRAME, passed);
    lastFrame = now;
    const guard = shedLoad({ load, count: particles.length }, seconds, MIN_PARTICLES);
    if (guard.count < particles.length) stars.length = Math.round(stars.length * STAR_SHARE_KEPT);
    load = guard.load;
    particles.length = streaksFor(guard.count, swallow.growth(), MIN_PARTICLES);
    if (!swallow.over()) paint(now, seconds, seconds);
    advanceFall(now);
    swallow.advance(Math.min(LONGEST_PULL_STEP, passed));
    frameRequest = requestAnimationFrame(frame);
  };

  const seedFlow = (stageWidth: number, scale: number): void => {
    particles = Array.from({ length: flowCount(stageWidth) }, () => spawnFlow(lines, scale, tones, random, true));
  };

  const rebuild = (): boolean => {
    layout = measure(surface);
    if (!layout) return false;
    if (layout.key === builtFor) return true;
    const { stageWidth, stageHeight, scale } = layout;
    const toPixels = ([x, y]: Point): Point => [stageWidth / 2 + x * scale, stageHeight / 2 + y * scale];
    builtFor = layout.key;
    fitSurfaces(surface, layout, light ? LIGHT_BUDGET : 1);
    tones = [readToken('--tone-hot'), readToken('--tone-lost-mid'), readToken('--tone-lost-edge')];
    starTone = readToken('--tone-star-far');
    lines = flowLines(toPixels);
    seedFlow(stageWidth, scale);
    stars = seedSky(layout.sky.width, layout.sky.height, random);
    surface.far.style.backgroundImage = paintFarStars(surface.farSheet, layout, starTone, random);
    return true;
  };

  const beginFall = (): void => {
    if (layout) seedFlow(layout.stageWidth, layout.scale);
    swallowed = false;
    surface.code.removeAttribute('data-done');
    section.removeAttribute('data-swallowed');
    letters = spellAddress(surface, address);
    fallStarted = performance.now();
    swallow.reset();
  };

  const start = (replay: boolean): void => {
    cancelAnimationFrame(frameRequest);
    if (document.hidden || !rebuild()) return;
    section.setAttribute('data-live', '');
    if (!motion().allowed()) {
      swallow.reset();
      paint(0, 0, STILL_FRAME);
      return;
    }
    if (replay || !swallowed) beginFall();
    if (layout) swallow.measure(layout.scale);
    lastFrame = performance.now();
    frameRequest = requestAnimationFrame(frame);
  };

  stretchRecord(surface.record, address);
  start(false);
  void document.fonts?.ready.then(() => start(false));
  window.addEventListener('resize', () => start(false));
  document.addEventListener('visibilitychange', () => start(false));
  motion().subscribe((allowed) => start(allowed));
  onThemeChange(() => {
    builtFor = '';
    start(false);
  });
}
