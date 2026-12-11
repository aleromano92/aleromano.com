import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeCanvas, fakeGl } from '../../mocks/webgl';
import { createBatch } from './debris';
import { createVeil } from './veil';

const BURN = [0.8, 0.1, 0.1] as const;
const HOT = [1, 0.9, 0.7] as const;

function someDebris() {
  const batch = createBatch();
  batch.vertices = 4;
  batch.corners = 6;
  return batch;
}

beforeEach(() => {
  vi.stubGlobal('window', { devicePixelRatio: 3 });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the sheet the falling pieces are drawn on', () => {
  it('cannot start without WebGL 2', () => {
    expect(createVeil(fakeCanvas(null).canvas)).toBeNull();
  });

  it('cannot start when its shader does not link', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(createVeil(fakeCanvas(fakeGl({ links: false }).gl).canvas)).toBeNull();
  });

  it('never draws sharper than twice the page', () => {
    const { canvas } = fakeCanvas(fakeGl().gl);

    createVeil(canvas)?.resize(300, 200);

    expect([canvas.width, canvas.height]).toEqual([600, 400]);
  });

  it('clears the view and draws nothing while no piece is falling', () => {
    const fake = fakeGl();

    createVeil(fakeCanvas(fake.gl).canvas)?.paint(createBatch(), 640, 300, BURN, HOT);

    expect(fake.named('clear')).toHaveLength(1);
    expect(fake.named('drawElements')).toHaveLength(0);
  });

  it('draws every falling piece in one call', () => {
    const fake = fakeGl();

    createVeil(fakeCanvas(fake.gl).canvas)?.paint(someDebris(), 640, 300, BURN, HOT);

    expect(fake.named('drawElements')).toHaveLength(1);
    expect(fake.named('drawElements')[0].args[1]).toBe(6);
  });

  it('wipes only what it drew', () => {
    const fake = fakeGl();
    const veil = createVeil(fakeCanvas(fake.gl).canvas);

    veil?.paint(createBatch(), 640, 300, BURN, HOT);
    veil?.wipe();

    expect(fake.named('clear')).toHaveLength(1);

    veil?.paint(someDebris(), 640, 300, BURN, HOT);
    veil?.wipe();
    veil?.wipe();

    expect(fake.named('clear')).toHaveLength(3);
  });

  it('takes a new picture of the page together with its smaller copies', () => {
    const fake = fakeGl();

    createVeil(fakeCanvas(fake.gl).canvas)?.refresh({} as HTMLCanvasElement);

    expect(fake.named('texImage2D')).toHaveLength(1);
    expect(fake.named('generateMipmap')).toHaveLength(1);
  });
});
