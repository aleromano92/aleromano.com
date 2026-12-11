import { readToken } from '../canvas';
import { advanceShard, appendShard, createBatch, cutShard, emptyBatch, type Launch, type Shard } from './debris';
import { aimLightFan, buildLightAtlas, type LightAtlas } from './light';
import { tide, type TugPose } from './pull';
import { createAtlas, type Sprite } from './raster';
import { createVeil, plainTint, type Tint } from './veil';

export interface InfallView {
  rate: number;
  cameraRadius: number;
  focal: number;
  holeX: number;
  holeY: number;
}

export interface Infall {
  fit(): void;
  prepare(): void;
  draw(element: Element): Sprite | null;
  take(sprite: Sprite, pose: TugPose, launch: Launch): void;
  advance(seconds: number, view: InfallView): number;
  falling(): number;
  clear(): void;
}

const MOST_FALLING = 18;

export function createInfall(): Infall | null {
  const canvas = document.createElement('canvas');
  const veil = createVeil(canvas);
  const atlas = createAtlas();
  if (!veil || !atlas) return null;
  canvas.className = 'lost-veil';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const batch = createBatch();
  let light: LightAtlas | null = null;
  let shards: Shard[] = [];
  let sent = 0;
  let wanted = 0;
  let burn: Tint = [0, 0, 0];
  let hot: Tint = [0, 0, 0];

  return {
    fit() {
      veil.resize(canvas.clientWidth, canvas.clientHeight);
    },

    prepare() {
      light ??= buildLightAtlas();
    },

    draw(element) {
      return atlas.sprite(element);
    },

    take(sprite, pose, launch) {
      const { u, v, uSpan, vSpan } = sprite;
      if (shards.length >= MOST_FALLING) shards.shift();
      wanted = Math.max(wanted, sprite.revision);
      shards.push(cutShard({ centreX: pose.x, centreY: pose.y, ...tide(pose, sprite.width, sprite.height), u, v, uSpan, vSpan }, launch));
    },

    advance(seconds, view) {
      if (shards.length === 0) {
        veil.wipe();
        return 0;
      }
      light ??= buildLightAtlas();
      const fan = aimLightFan(light, view.cameraRadius);
      const before = shards.length;
      emptyBatch(batch);
      shards = shards.filter((shard) => {
        advanceShard(shard, seconds, view.rate);
        return appendShard(batch, shard, fan, view.focal);
      });
      if (wanted > sent) {
        sent = atlas.revision();
        veil.refresh(atlas.canvas);
      }
      veil.paint(batch, view.holeX, view.holeY, burn, hot);
      return before - shards.length;
    },

    falling() {
      return shards.length;
    },

    clear() {
      shards = [];
      atlas.clear();
      veil.wipe();
      burn = plainTint(readToken('--tone-burn'));
      hot = plainTint(readToken('--tone-hot'));
    },
  };
}
