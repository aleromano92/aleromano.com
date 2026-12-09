import { between, clamp, rgba, type Random } from '../canvas';
import { endAngle, type HorizonLayout } from './geometry';
import type { HorizonTones } from './tones';

interface SoftLayer {
  tone: string;
  lane: number;
  lineWidth: number;
  alpha: number;
  floor: number;
  power?: number;
  blur: number;
  twice?: boolean;
}

interface Wave {
  frequency: number;
  phase: number;
}

interface Ramp {
  tone: string;
  alpha: number;
  floor: number;
  power: number;
  wave?: Wave;
}

const RAMP_STOPS = 32;
const RAMP_MARGIN = 80;
const FILAMENTS = 44;
const FAR_OFFSET = 4;

export function rampValue(x: number, ramp: Ramp, layout: HorizonLayout): number {
  const distance = (x - layout.glowX) / layout.glowSigma;
  const level = ramp.alpha * (ramp.floor + (1 - ramp.floor) * Math.pow(1 / (1 + distance * distance), ramp.power));
  return ramp.wave ? level * (0.5 + 0.5 * Math.sin(ramp.wave.frequency * x + ramp.wave.phase)) : level;
}

function rampGradient(ctx: CanvasRenderingContext2D, ramp: Ramp, layout: HorizonLayout): CanvasGradient {
  const gradient = ctx.createLinearGradient(-RAMP_MARGIN, 0, layout.width + RAMP_MARGIN, 0);
  for (let stop = 0; stop <= RAMP_STOPS; stop++) {
    const x = -RAMP_MARGIN + ((layout.width + 2 * RAMP_MARGIN) * stop) / RAMP_STOPS;
    gradient.addColorStop(stop / RAMP_STOPS, rgba(ramp.tone, rampValue(x, ramp, layout)));
  }
  return gradient;
}

function strokeArc(ctx: CanvasRenderingContext2D, layout: HorizonLayout, lane: number): void {
  ctx.beginPath();
  ctx.arc(
    layout.cx,
    layout.cy - layout.top,
    layout.radius - lane,
    Math.PI / 2 - layout.start,
    Math.PI / 2 - endAngle(layout),
    true,
  );
  ctx.stroke();
}

function fillGlow(
  ctx: CanvasRenderingContext2D,
  layout: HorizonLayout,
  centre: { x: number; y: number },
  glow: { radius: number; squash: number; stops: [number, string][] },
): void {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, glow.radius);
  for (const [offset, colour] of glow.stops) gradient.addColorStop(offset, colour);
  ctx.save();
  ctx.translate(centre.x, centre.y);
  ctx.rotate(-layout.glowAngle);
  ctx.scale(1, glow.squash);
  ctx.fillStyle = gradient;
  ctx.fillRect(-glow.radius, -glow.radius, glow.radius * 2, glow.radius * 2);
  ctx.restore();
}

function drawSoftLayers(
  ctx: CanvasRenderingContext2D,
  layout: HorizonLayout,
  layers: readonly SoftLayer[],
  bandScale: number,
): void {
  const far = FAR_OFFSET * layout.height;
  ctx.save();
  ctx.translate(0, -far);
  ctx.shadowOffsetY = far * bandScale;
  for (const layer of layers) {
    ctx.strokeStyle = rampGradient(
      ctx,
      { tone: layer.tone, alpha: layer.alpha, floor: layer.floor, power: layer.power ?? 1 },
      layout,
    );
    ctx.lineWidth = layer.lineWidth * layout.unit;
    ctx.shadowColor = `rgb(${layer.tone})`;
    ctx.shadowBlur = layer.blur * layout.unit * bandScale;
    strokeArc(ctx, layout, layer.lane * layout.unit);
    if (layer.twice) strokeArc(ctx, layout, layer.lane * layout.unit);
  }
  ctx.restore();
}

function drawFilaments(ctx: CanvasRenderingContext2D, layout: HorizonLayout, tones: HorizonTones, random: Random): void {
  const palette = [tones.hot, tones.body, tones.body, tones.edge, tones.body];
  for (let index = 0; index < FILAMENTS; index++) {
    const spread = Math.pow(random(), 1.4);
    ctx.strokeStyle = rampGradient(
      ctx,
      {
        tone: palette[index % palette.length],
        alpha: between(random, 0.3, 0.85) * (1 - 0.6 * spread),
        floor: 0.04,
        power: 1.1 + spread,
        wave: { frequency: between(random, 0.004, 0.02), phase: between(random, 0, 6.28) },
      },
      layout,
    );
    ctx.lineWidth = between(random, 0.5, 1.6);
    strokeArc(ctx, layout, (spread * 56 - 8) * layout.unit);
  }
}

function bandLayers(tones: HorizonTones): SoftLayer[] {
  return [
    { lane: 16, lineWidth: 30, tone: tones.haze, alpha: 0.5, floor: 0.2, blur: 60 },
    { lane: 8, lineWidth: 22, tone: tones.edge, alpha: 0.75, floor: 0.25, blur: 26 },
    { lane: 3.5, lineWidth: 15, tone: tones.body, alpha: 1, floor: 0.4, blur: 12, twice: true },
    { lane: 0, lineWidth: 5, tone: tones.hot, alpha: 1, floor: 0.7, blur: 5, twice: true },
  ];
}

export function drawBand(
  ctx: CanvasRenderingContext2D,
  layout: HorizonLayout,
  tones: HorizonTones,
  bandScale: number,
  random: Random,
): void {
  const centre = {
    x: layout.cx + layout.radius * Math.sin(layout.glowAngle),
    y: layout.cy + layout.radius * Math.cos(layout.glowAngle) - layout.top,
  };
  const shine = clamp(layout.width * 0.42, 240, 640);
  const flare = clamp(layout.width * 0.16, 90, 240);
  ctx.clearRect(0, 0, layout.width, layout.height);
  ctx.globalCompositeOperation = 'source-over';
  drawSoftLayers(
    ctx,
    layout,
    tones.under.map((layer) => ({ ...layer })),
    bandScale,
  );
  ctx.globalCompositeOperation = 'lighter';
  fillGlow(ctx, layout, centre, {
    radius: shine,
    squash: 0.42,
    stops: [
      [0, `rgba(${tones.shine},${tones.shineGain})`],
      [0.3, `rgba(${tones.shine},${tones.shineGain * 0.45})`],
      [1, `rgba(${tones.shine},0)`],
    ],
  });
  drawSoftLayers(ctx, layout, bandLayers(tones), bandScale);
  drawFilaments(ctx, layout, tones, random);
  ctx.strokeStyle = rampGradient(ctx, { tone: tones.hot, alpha: 1, floor: 0.75, power: 1 }, layout);
  ctx.lineWidth = 2.6 * layout.unit;
  strokeArc(ctx, layout, 0);
  fillGlow(ctx, layout, centre, {
    radius: flare,
    squash: 0.05,
    stops: [
      [0, `rgba(${tones.white},0.95)`],
      [0.25, `rgba(${tones.hot},0.5)`],
      [1, `rgba(${tones.hot},0)`],
    ],
  });
}
