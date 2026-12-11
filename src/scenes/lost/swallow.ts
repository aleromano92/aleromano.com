import { captureTimes, coverGrowth, devoured, holeGrowth, nightfall, tug, tugPose, warningStage, type Offset, type TugPose } from './pull';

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

export interface Sink<Picture> {
  draw(element: HTMLElement): Picture | null;
  take(picture: Picture, pose: TugPose): void;
}

interface Pulled<Picture> {
  element: HTMLElement;
  rest: Offset;
  pinned: boolean;
  capturedAt: number;
  phase: number;
  picture: Picture | null;
  drawn: boolean;
  gone: boolean;
}

export interface Swallow {
  measure(holeRadius: number): void;
  advance(seconds: number, hole: Offset): void;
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

export function centreOf(element: Element): Offset {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function clearPose(element: HTMLElement): void {
  element.style.transform = '';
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

function tidalTransform(pose: TugPose, offset: Offset): string {
  const shift = `translate(${(pose.x - offset.x).toFixed(1)}px,${(pose.y - offset.y).toFixed(1)}px)`;
  const squeeze = `scale(${pose.stretch.toFixed(3)},${pose.squash.toFixed(3)})`;
  return `${shift} rotate(${pose.angle.toFixed(3)}rad) ${squeeze} rotate(${(-pose.angle).toFixed(3)}rad)`;
}

export function createSwallow<Picture>(section: HTMLElement, stage: HTMLElement, light: boolean, sink: Sink<Picture>): Swallow {
  const warning = section.querySelector<HTMLElement>('[data-warning]');
  const messages: string[] = JSON.parse(warning?.dataset.warnings ?? '[]');
  if (!light) section.querySelectorAll<HTMLElement>('[data-pull-words]').forEach(splitWords);
  const pulledElements = pulledSelector(!light);
  let pulled: Pulled<Picture>[] = [];
  let gone = new WeakSet<HTMLElement>();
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

  const capture = (item: Pulled<Picture>, pose: TugPose): void => {
    item.gone = true;
    gone.add(item.element);
    item.element.style.transform = '';
    item.element.style.willChange = '';
    item.element.style.visibility = 'hidden';
    if (item.picture) sink.take(item.picture, pose);
  };

  const place = (item: Pulled<Picture>, hole: Offset): void => {
    if (item.gone || tug(elapsed, item.capturedAt) === 0) return;
    if (!item.drawn) {
      item.drawn = true;
      item.picture = sink.draw(item.element);
    }
    const scroll = item.pinned ? 0 : window.scrollY;
    const offset = { x: item.rest.x - hole.x, y: item.rest.y - scroll - hole.y };
    const pose = tugPose(offset, elapsed, item.capturedAt, item.phase);
    if (elapsed >= item.capturedAt) {
      capture(item, pose);
      return;
    }
    item.element.style.willChange = 'transform';
    item.element.style.transform = tidalTransform(pose, offset);
  };

  return {
    measure(holeRadius) {
      const candidates = outermost([...document.querySelectorAll<HTMLElement>(pulledElements)]);
      candidates.filter((element) => !gone.has(element)).forEach(clearPose);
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
        picture: null,
        drawn: false,
        gone: gone.has(element),
      }));
    },

    advance(seconds, hole) {
      elapsed += Math.max(0, seconds);
      section.style.setProperty('--night', nightfall(elapsed).toFixed(3));
      showWarning(devoured(elapsed) ? -1 : warningStage(elapsed));
      section.toggleAttribute('data-devoured', devoured(elapsed));
      document.body.toggleAttribute('data-devoured', devoured(elapsed));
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
      gone = new WeakSet();
      section.style.removeProperty('--night');
      pulled.forEach((item) => {
        item.gone = false;
        item.drawn = false;
        item.picture = null;
        clearPose(item.element);
      });
      showWarning(-1);
      section.removeAttribute('data-devoured');
      document.body.removeAttribute('data-devoured');
    },
  };
}
