import { captureProgress, captureTimes, coverGrowth, devoured, holeGrowth, nightfall, pullPose, tug, warningStage, type Offset } from './pull';

const PULLED_ALWAYS = [
  '[data-header] .brand',
  '[data-header] .menu-btn',
  '[data-header] .nav a',
  '[data-header] .lang a',
  '[data-header] [data-toggle-theme]',
  '.lost-in > .label',
  '.lost-in .actions > *',
  '.lost-path',
  'footer .cta-in .label',
  'footer .cta-in h2',
  'footer .cta-in .btn',
  'footer .ft-text a',
  'footer .ft-text > p:first-child',
  'footer .ft-social a',
];

export function pulledSelector(byWord: boolean): string {
  return [...PULLED_ALWAYS, byWord ? '.lost-in [data-pull-words] > span' : '.lost-in [data-pull-words]'].join(',');
}

interface Pulled {
  element: HTMLElement;
  rest: Offset;
  pinned: boolean;
  capturedAt: number;
  phase: number;
}

export interface Swallow {
  measure(holeRadius: number): void;
  advance(seconds: number): void;
  over(): boolean;
  growth(): number;
  reset(): void;
}

export function outermost<T extends { contains(other: T): boolean }>(elements: readonly T[]): T[] {
  return elements.filter((element) => !elements.some((other) => other !== element && other.contains(element)));
}

function splitWords(target: HTMLElement): void {
  const words = (target.textContent ?? '').trim().split(/\s+/);
  target.textContent = '';
  words.forEach((word, index) => {
    if (index > 0) target.append(' ');
    const span = document.createElement('span');
    span.textContent = word;
    target.append(span);
  });
}

function centreOf(element: Element): Offset {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function clearPose(element: HTMLElement): void {
  element.style.transform = '';
  element.style.opacity = '';
  element.style.visibility = '';
  element.style.willChange = '';
}

function viewportCorners(hole: Offset): Offset[] {
  const { innerWidth: width, innerHeight: height } = window;
  return [
    { x: -hole.x, y: -hole.y },
    { x: width - hole.x, y: -hole.y },
    { x: -hole.x, y: height - hole.y },
    { x: width - hole.x, y: height - hole.y },
  ];
}

export function createSwallow(section: HTMLElement, stage: HTMLElement, light: boolean): Swallow {
  const warning = section.querySelector<HTMLElement>('[data-warning]');
  const messages: string[] = JSON.parse(warning?.dataset.warnings ?? '[]');
  if (!light) section.querySelectorAll<HTMLElement>('[data-pull-words]').forEach(splitWords);
  const pulledElements = pulledSelector(!light);
  let pulled: Pulled[] = [];
  let cover = 1;
  let shownWarning = -1;
  let elapsed = 0;

  const showWarning = (index: number): void => {
    if (!warning || index === shownWarning) return;
    shownWarning = index;
    const text = warning.querySelector('.toast-text');
    if (text && index >= 0) text.textContent = messages[index] ?? '';
    warning.toggleAttribute('data-shown', index >= 0);
    warning.toggleAttribute('data-urgent', index === messages.length - 1);
    if (index >= 0) document.body.dataset.pull = String(index);
    else delete document.body.dataset.pull;
  };

  const place = (item: Pulled, hole: Offset): void => {
    if (tug(elapsed, item.capturedAt) === 0) return;
    const { style } = item.element;
    if (captureProgress(elapsed, item.capturedAt) >= 1) {
      style.visibility = 'hidden';
      style.willChange = '';
      return;
    }
    const scroll = item.pinned ? 0 : window.scrollY;
    const offset = { x: item.rest.x - hole.x, y: item.rest.y - scroll - hole.y };
    const pose = pullPose(offset, elapsed, item.capturedAt, item.phase);
    const shift = `translate(${(pose.x - offset.x).toFixed(1)}px,${(pose.y - offset.y).toFixed(1)}px)`;
    style.willChange = 'transform, opacity';
    style.transform = `${shift} rotate(${pose.rotate.toFixed(3)}rad) scale(${pose.stretch.toFixed(3)},${pose.squash.toFixed(3)})`;
    style.opacity = pose.opacity.toFixed(3);
  };

  return {
    measure(holeRadius) {
      const candidates = outermost([...document.querySelectorAll<HTMLElement>(pulledElements)]);
      [...pulled.map(({ element }) => element), ...candidates].forEach(clearPose);
      const hole = centreOf(stage);
      cover = coverGrowth(holeRadius, viewportCorners(hole));
      const visible = candidates.filter((element) => element.getClientRects().length > 0);
      const rests = visible.map((element) => {
        const pinned = element.closest('[data-header]') !== null;
        const centre = centreOf(element);
        return { pinned, rest: { x: centre.x, y: centre.y + (pinned ? 0 : window.scrollY) } };
      });
      const times = captureTimes(
        rests.map(({ rest, pinned }) => Math.hypot(rest.x - hole.x, rest.y - (pinned ? 0 : window.scrollY) - hole.y)),
        visible.map((element) => element.hasAttribute('data-pull-last')),
      );
      pulled = visible.map((element, index) => ({
        element,
        ...rests[index],
        capturedAt: times[index],
        phase: index * 2.399,
      }));
    },

    advance(seconds) {
      elapsed += Math.max(0, seconds);
      stage.style.scale = holeGrowth(elapsed, cover).toFixed(4);
      section.style.setProperty('--night', nightfall(elapsed).toFixed(3));
      showWarning(devoured(elapsed) ? -1 : warningStage(elapsed));
      section.toggleAttribute('data-devoured', devoured(elapsed));
      document.body.toggleAttribute('data-devoured', devoured(elapsed));
      const hole = centreOf(stage);
      pulled.forEach((item) => place(item, hole));
    },

    growth() {
      return holeGrowth(elapsed, cover);
    },

    over() {
      return devoured(elapsed);
    },

    reset() {
      elapsed = 0;
      stage.style.scale = '';
      section.style.removeProperty('--night');
      pulled.forEach(({ element }) => clearPose(element));
      showWarning(-1);
      section.removeAttribute('data-devoured');
      document.body.removeAttribute('data-devoured');
    },
  };
}
