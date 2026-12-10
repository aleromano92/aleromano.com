export interface UnderLayer {
  tone: string;
  lane: number;
  lineWidth: number;
  alpha: number;
  floor: number;
  power: number;
  blur: number;
}

export interface HorizonTones {
  hot: string;
  body: string;
  edge: string;
  haze: string;
  shine: string;
  white: string;
  star: string;
  near: string[];
  far: string[];
  shineGain: number;
  stars: boolean;
  under: UnderLayer[];
}

const UNDER_LAYERS: Omit<UnderLayer, 'tone'>[] = [
  { lane: 40, lineWidth: 110, alpha: 0.5, floor: 0.04, power: 1.1, blur: 60 },
  { lane: 24, lineWidth: 78, alpha: 0.62, floor: 0.03, power: 1.2, blur: 42 },
  { lane: 9, lineWidth: 52, alpha: 0.96, floor: 0.03, power: 1.2, blur: 26 },
  { lane: 1, lineWidth: 17, alpha: 0.9, floor: 0.5, power: 1, blur: 8 },
];

const ON = '1';

export function readTones(read: (name: string) => string): HorizonTones {
  const trio = (prefix: string) => [1, 2, 3].map((index) => read(`${prefix}-${index}`));
  return {
    hot: read('--tone-hot'),
    body: read('--tone-body'),
    edge: read('--tone-edge'),
    haze: read('--tone-haze'),
    shine: read('--tone-shine'),
    white: read('--tone-white'),
    star: read('--tone-star'),
    near: trio('--tone-near'),
    far: trio('--tone-far'),
    shineGain: Number.parseFloat(read('--hz-shine')) || 0,
    stars: read('--hz-stars') === ON,
    under:
      read('--hz-under') === ON
        ? UNDER_LAYERS.map((layer, index) => ({ ...layer, tone: read(`--tone-under-${index + 1}`) }))
        : [],
  };
}
