import { cased, emptyShelves, localReference, shelve, wordSpans, type Shelves } from './atlas';

const ATLAS_SIZE = 2048;
const SHARPNESS = 2;
const BLEED = 4;
const SVG_PAINT = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-opacity',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'opacity',
  'display',
  'visibility',
  'color',
  'filter',
];
const STOP_PAINT = ['stop-color', 'stop-opacity'];

export interface Sprite {
  width: number;
  height: number;
  u: number;
  v: number;
  uSpan: number;
  vSpan: number;
  revision: number;
}

export interface Atlas {
  canvas: HTMLCanvasElement;
  sprite(element: Element): Sprite | null;
  revision(): number;
  clear(): void;
}

interface Easel {
  context: CanvasRenderingContext2D;
  touch: () => void;
  current(): number;
}

function paintBox(context: CanvasRenderingContext2D, element: Element, style: CSSStyleDeclaration): void {
  const box = element.getBoundingClientRect();
  const border = parseFloat(style.borderTopWidth) || 0;
  const radius = parseFloat(style.borderTopLeftRadius) || 0;
  context.beginPath();
  context.roundRect(box.left + border / 2, box.top + border / 2, box.width - border, box.height - border, Math.max(0, radius - border / 2));
  context.fillStyle = style.backgroundColor;
  context.fill();
  if (border === 0 || style.borderTopStyle === 'none') return;
  context.lineWidth = border;
  context.strokeStyle = style.borderTopColor;
  context.stroke();
}

function paintText(context: CanvasRenderingContext2D, node: Text, style: CSSStyleDeclaration): void {
  const range = document.createRange();
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fillStyle = style.color;
  context.textBaseline = 'alphabetic';
  if ('letterSpacing' in context) context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
  for (const [start, end] of wordSpans(node.data)) {
    range.setStart(node, start);
    range.setEnd(node, end);
    const box = range.getBoundingClientRect();
    if (box.width === 0) continue;
    const word = cased(node.data.slice(start, end), style.textTransform);
    const metrics = context.measureText(word);
    context.fillText(word, box.left, box.top + (box.height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2);
  }
}

function paintOf(element: Element): readonly string[] {
  if (element instanceof SVGStopElement) return STOP_PAINT;
  return element.closest('defs, symbol') ? [] : SVG_PAINT;
}

function standalone(drawing: SVGSVGElement, width: number, height: number): string {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  const originals = [drawing, ...drawing.querySelectorAll<SVGElement>('*')];
  const copies = [copy, ...copy.querySelectorAll<SVGElement>('*')];
  originals.forEach((original, index) => {
    const computed = getComputedStyle(original);
    for (const property of paintOf(original)) {
      copies[index].style.setProperty(property, localReference(computed.getPropertyValue(property)));
    }
  });
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
}

function paintDrawing(easel: Easel, drawing: SVGSVGElement, alpha: number): void {
  const box = drawing.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return;
  const { context } = easel;
  const placed = context.getTransform();
  const issue = easel.current();
  const touch = easel.touch;
  const image = new Image();
  image.onload = () => {
    if (issue !== easel.current()) return;
    context.save();
    context.setTransform(placed);
    context.globalAlpha = alpha;
    context.drawImage(image, box.left, box.top, box.width, box.height);
    context.restore();
    touch();
  };
  image.src = standalone(drawing, box.width, box.height);
}

function clipped(element: Element, style: CSSStyleDeclaration): boolean {
  if (style.display === 'none' || style.visibility === 'hidden') return true;
  const box = element.getBoundingClientRect();
  return style.overflow === 'hidden' && box.width <= 1 && box.height <= 1;
}

function paintNode(easel: Easel, node: Node, alpha: number): void {
  const { context } = easel;
  if (node instanceof Text) {
    if (!node.parentElement) return;
    context.globalAlpha = alpha;
    paintText(context, node, getComputedStyle(node.parentElement));
    return;
  }
  if (!(node instanceof Element)) return;
  const style = getComputedStyle(node);
  if (clipped(node, style)) return;
  const shown = alpha * Number(style.opacity);
  if (node instanceof SVGSVGElement) {
    paintDrawing(easel, node, shown);
    return;
  }
  context.globalAlpha = shown;
  paintBox(context, node, style);
  node.childNodes.forEach((child) => paintNode(easel, child, shown));
}

export function createAtlas(): Atlas | null {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return null;
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const scale = SHARPNESS;
  let shelves: Shelves = emptyShelves(ATLAS_SIZE);
  let revision = 0;
  let issue = 0;
  const easel: Easel = { context, touch: () => undefined, current: () => issue };

  return {
    canvas,

    sprite(element) {
      const box = element.getBoundingClientRect();
      const width = box.width + 2 * BLEED;
      const height = box.height + 2 * BLEED;
      const slot = shelve(shelves, Math.ceil(width * scale), Math.ceil(height * scale));
      if (!slot || box.width === 0) return null;
      const made: Sprite = {
        width,
        height,
        u: slot.x / ATLAS_SIZE,
        v: slot.y / ATLAS_SIZE,
        uSpan: (width * scale) / ATLAS_SIZE,
        vSpan: (height * scale) / ATLAS_SIZE,
        revision: ++revision,
      };
      easel.touch = () => {
        made.revision = ++revision;
      };
      context.save();
      context.beginPath();
      context.rect(slot.x, slot.y, Math.ceil(width * scale), Math.ceil(height * scale));
      context.clip();
      context.setTransform(scale, 0, 0, scale, slot.x - (box.left - BLEED) * scale, slot.y - (box.top - BLEED) * scale);
      paintNode(easel, element, 1);
      context.restore();
      return made;
    },

    revision: () => revision,

    clear() {
      issue++;
      revision++;
      shelves = emptyShelves(ATLAS_SIZE);
      context.clearRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
    },
  };
}
