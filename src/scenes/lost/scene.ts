import { afterFirstPaint, readToken } from '../canvas';
import { motion } from '../../scripts/motion';
import { onThemeChange } from '../../scripts/theme';
import { launchFor } from './debris';
import { fallDelay, spelledAddress, stretchedLetter } from './fall';
import { calmPace, keepPace } from './pace';
import { createInfall, type Infall } from './infall';
import type { Offset, TugPose } from './pull';
import type { Sprite } from './raster';
import { createSpace, linearTone, type Space, type SpaceTones, type SpaceView } from './space';
import { cameraRadiusForShadow, lapse, shadowAngle } from './spacetime';
import { centreOf, createSwallow } from './swallow';

const SPACE_PIXELS = 1_600_000;
const FEWEST_PIXELS = 250_000;
const SHARPEST = 2;
const LIGHT_DEVICES = '(max-width: 58rem), (pointer: coarse)';
const LIGHT_BUDGET = 0.5;
const FINE_GRAIN = 6;
const COARSE_GRAIN = 10;
const HOLE_SHARE_OF_STAGE = 10.6 / 84;
const FAR_CAMERA = 60;
const LATITUDE = 0.12;
const ROLL = (10 * Math.PI) / 180;
const CLOCK_RATE = 26;
const SKY_TURN_RATE = 0.0005;
const MARCH_STEPS = 180;
const EXPOSURE = 1.5;
const EXPOSURE_EASES = 0.7;
const ADDRESS_SERIAL = 7;
const FLARE_PER_PIECE = 0.3;
const BRIGHTEST_FLARE = 1.5;
const FLARE_FADES = 0.7;
const LONGEST_FRAME = 0.05;
const LONGEST_PULL_STEP = 1;
const PREPARE_AFTER = 300;

interface Surfaces {
  section: HTMLElement;
  stage: HTMLElement;
  code: HTMLElement;
  record: HTMLElement;
  canvas: HTMLCanvasElement;
}

interface LostLayout {
  key: string;
  width: number;
  height: number;
  holeX: number;
  holeY: number;
  shadow: number;
  focal: number;
}

interface Letter {
  element: HTMLElement;
  sprite: Sprite | null;
  delay: number;
  released: boolean;
}

function surfaces(section: HTMLElement): Surfaces | null {
  const stage = section.querySelector<HTMLElement>('.lost-stage');
  const code = section.querySelector<HTMLElement>('.lost-code');
  const record = section.querySelector<HTMLElement>('[data-stretch]');
  const canvas = section.querySelector<HTMLCanvasElement>('.lost-space');
  if (!stage || !code || !record || !canvas) return null;
  return { section, stage, code, record, canvas };
}

function measure(surface: Surfaces): LostLayout | null {
  const box = surface.section.getBoundingClientRect();
  const stage = surface.stage.getBoundingClientRect();
  const width = surface.section.clientWidth;
  const height = surface.section.clientHeight;
  if (!width || !stage.width) return null;
  const shadow = stage.width * HOLE_SHARE_OF_STAGE;
  return {
    key: [width, height, stage.width, stage.height, window.innerWidth, window.innerHeight].join('x'),
    width,
    height,
    holeX: stage.left - box.left + stage.width / 2,
    holeY: stage.top - box.top + stage.height / 2,
    shadow,
    focal: shadow / Math.tan(shadowAngle(FAR_CAMERA)),
  };
}

function readTones(): SpaceTones {
  return {
    void: linearTone(readToken('--tone-void')),
    hot: linearTone(readToken('--tone-hot')),
    body: linearTone(readToken('--tone-body')),
    edge: linearTone(readToken('--tone-edge')),
    haze: linearTone(readToken('--tone-haze')),
    star: linearTone(readToken('--tone-star')),
  };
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

function spellAddress(code: HTMLElement, address: string, infall: Infall): Letter[] {
  return letterSpans(code, spelledAddress(address)).map((element, index, spans) => ({
    element,
    sprite: element.textContent?.trim() ? infall.draw(element) : null,
    delay: fallDelay(index, spans.length),
    released: false,
  }));
}

function atRest(offset: Offset): TugPose {
  return { x: offset.x, y: offset.y, angle: 0, stretch: 1, squash: 1 };
}

function pixelBudget(layout: LostLayout, light: boolean): number {
  const ratio = Math.min(window.devicePixelRatio || 1, SHARPEST);
  return Math.min(SPACE_PIXELS * (light ? LIGHT_BUDGET : 1), layout.width * layout.height * ratio * ratio);
}

function whenIdle(work: () => void): void {
  if ('requestIdleCallback' in window) window.requestIdleCallback(work);
  else setTimeout(work, PREPARE_AFTER);
}

function ignite(surface: Surfaces, space: Space, infall: Infall, address: string): void {
  const { section } = surface;
  const light = window.matchMedia(LIGHT_DEVICES).matches;
  const grain = light ? COARSE_GRAIN : FINE_GRAIN;
  let layout: LostLayout | null = null;
  let builtFor = '';
  let tones = readTones();
  let letters: Letter[] = [];
  let fallStarted = 0;
  let serial = 0;
  let clock = 0;
  let flare = 0;
  let pace = calmPace(SPACE_PIXELS);
  let frameRequest = 0;
  let lastFrame = Number.NaN;
  let scripting = 0;

  const cameraRadius = (): number =>
    layout ? cameraRadiusForShadow((layout.shadow * swallow.growth()) / layout.focal) : FAR_CAMERA;

  const launch = (order: number) => launchFor(order, cameraRadius(), layout?.focal ?? 1, grain);

  const swallow = createSwallow<Sprite>(section, surface.stage, light, {
    draw: (element) => infall.draw(element),
    take: (sprite, pose) => infall.take(sprite, pose, launch(serial++)),
  });

  const view = (layout: LostLayout, camera: number): SpaceView => ({
    holeX: layout.holeX,
    holeY: layout.holeY,
    focal: layout.focal,
    cameraRadius: camera,
    latitude: LATITUDE,
    roll: ROLL,
    time: clock,
    skyTurn: clock * SKY_TURN_RATE,
    flare,
    exposure: EXPOSURE * swallow.growth() ** -EXPOSURE_EASES,
    steps: MARCH_STEPS,
  });

  const releaseLetters = (now: number, hole: Offset): void => {
    for (const letter of letters) {
      if (letter.released || now - fallStarted < letter.delay) continue;
      const centre = centreOf(letter.element);
      letter.released = true;
      letter.element.style.visibility = 'hidden';
      if (letter.sprite) infall.take(letter.sprite, atRest({ x: centre.x - hole.x, y: centre.y - hole.y }), launch(ADDRESS_SERIAL));
    }
  };

  const easeLoad = (layout: LostLayout, seconds: number): void => {
    const next = keepPace(pace, { seconds, scripting }, FEWEST_PIXELS);
    const shed = next.budget < pace.budget;
    pace = next;
    if (shed) space.resize(layout.width, layout.height, pace.budget);
  };

  const frame = (now: number): void => {
    const began = performance.now();
    if (!layout) return;
    if (space.lost()) {
      section.removeAttribute('data-live');
      return;
    }
    const passed = Number.isNaN(lastFrame) ? 0 : (now - lastFrame) / 1000;
    const seconds = Math.min(LONGEST_FRAME, passed);
    lastFrame = now;
    easeLoad(layout, seconds);
    const hole = centreOf(surface.stage);
    swallow.advance(Math.min(LONGEST_PULL_STEP, passed), hole);
    if (swallow.over()) {
      infall.clear();
      lastFrame = Number.NaN;
      return;
    }
    releaseLetters(now, hole);
    const camera = cameraRadius();
    const rate = CLOCK_RATE / lapse(camera);
    clock += seconds * rate;
    const swallowed = infall.advance(seconds, { rate, cameraRadius: camera, focal: layout.focal, holeX: hole.x, holeY: hole.y });
    flare = Math.min(BRIGHTEST_FLARE, flare * Math.exp(-seconds / FLARE_FADES) + FLARE_PER_PIECE * swallowed);
    space.paint(view(layout, camera), tones);
    scripting = (performance.now() - began) / 1000;
    frameRequest = requestAnimationFrame(frame);
  };

  const rebuild = (): boolean => {
    layout = measure(surface);
    if (!layout) return false;
    if (layout.key === builtFor) return true;
    builtFor = layout.key;
    pace = calmPace(pixelBudget(layout, light));
    tones = readTones();
    space.resize(layout.width, layout.height, pace.budget);
    infall.fit();
    infall.clear();
    return true;
  };

  const beginFall = (): void => {
    infall.clear();
    swallow.reset();
    clock = 0;
    flare = 0;
    letters = spellAddress(surface.code, address, infall);
    fallStarted = performance.now();
  };

  const holdStill = (layout: LostLayout): void => {
    swallow.reset();
    infall.clear();
    letters = [];
    surface.code.textContent = '';
    clock = 0;
    flare = 0;
    space.paint(view(layout, FAR_CAMERA), tones);
  };

  const start = (replay: boolean): void => {
    cancelAnimationFrame(frameRequest);
    if (document.hidden || space.lost() || !rebuild() || !layout) {
      lastFrame = Number.NaN;
      return;
    }
    section.setAttribute('data-live', '');
    if (!motion().allowed()) {
      lastFrame = Number.NaN;
      holdStill(layout);
      return;
    }
    if (replay || letters.some((letter) => !letter.released) || letters.length === 0) beginFall();
    swallow.measure(layout.shadow);
    frameRequest = requestAnimationFrame(frame);
  };

  start(false);
  whenIdle(() => infall.prepare());
  void document.fonts?.ready.then(() => start(false));
  window.addEventListener('resize', () => start(false));
  document.addEventListener('visibilitychange', () => start(false));
  motion().subscribe((allowed) => start(allowed));
  onThemeChange(() => {
    builtFor = '';
    start(false);
  });
}

export function mountLost(section: HTMLElement): void {
  const surface = surfaces(section);
  if (!surface) return;
  const address = surface.record.textContent ?? '';
  stretchRecord(surface.record, address);
  afterFirstPaint(async () => {
    const space = await createSpace(surface.canvas);
    const infall = space && createInfall();
    if (space && infall) ignite(surface, space, infall, address);
  });
}
