import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeCanvas, fakeGl } from '../../mocks/webgl';
import { createSpace, type SpaceTones, type SpaceView } from './space';

const TONE = [0.1, 0.2, 0.3] as const;
const TONES: SpaceTones = { void: TONE, hot: TONE, body: TONE, edge: TONE, haze: TONE, star: TONE };
const VIEW: SpaceView = {
  holeX: 640,
  holeY: 300,
  focal: 900,
  cameraRadius: 60,
  latitude: 0.12,
  roll: 0.17,
  time: 4,
  skyTurn: 0.002,
  flare: 0,
  exposure: 1.5,
  steps: 180,
};
const UNIFORMS = ['uDirect', 'uHole', 'uFocal', 'uSteps', 'uSpan'];
const AMPLE = 1_600_000;

beforeEach(() => {
  vi.stubGlobal('window', { devicePixelRatio: 1 });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('starting the simulated sky', () => {
  it('cannot start without WebGL 2', async () => {
    await expect(createSpace(fakeCanvas(null).canvas)).resolves.toBeNull();
  });

  it('refuses a browser that would draw it slowly in software', async () => {
    const { canvas, asked } = fakeCanvas(fakeGl().gl);

    await createSpace(canvas);

    expect(asked[0]).toEqual(['webgl2', expect.objectContaining({ failIfMajorPerformanceCaveat: true })]);
  });

  it('cannot start when its shader does not link', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(createSpace(fakeCanvas(fakeGl({ links: false }).gl).canvas)).resolves.toBeNull();
  });

  it('knows when its context is gone', async () => {
    const fake = fakeGl();
    const space = await createSpace(fakeCanvas(fake.gl).canvas);

    expect(space?.lost()).toBe(false);

    fake.lose();

    expect(space?.lost()).toBe(true);
  });
});

describe('sizing the simulated sky', () => {
  it('draws as sharp as the screen while the budget allows', async () => {
    const { canvas } = fakeCanvas(fakeGl().gl);
    const space = await createSpace(canvas);

    space?.resize(400, 300, AMPLE);

    expect([canvas.width, canvas.height]).toEqual([400, 300]);
  });

  it('draws fewer pixels than the screen has once the budget is spent', async () => {
    const { canvas } = fakeCanvas(fakeGl().gl);
    const space = await createSpace(canvas);

    space?.resize(2560, 1440, AMPLE);

    expect(canvas.width * canvas.height).toBeLessThanOrEqual(AMPLE * 1.01);
    expect(canvas.width * canvas.height).toBeGreaterThan(AMPLE * 0.99);
    expect(canvas.width / canvas.height).toBeCloseTo(2560 / 1440, 2);
  });
});

describe('painting the simulated sky', () => {
  it('paints into a float target and then develops it with its glare', async () => {
    const fake = fakeGl({ uniforms: UNIFORMS });
    const space = await createSpace(fakeCanvas(fake.gl).canvas);

    space?.resize(1280, 800, AMPLE);
    space?.paint(VIEW, TONES);

    expect(fake.named('drawArrays')).toHaveLength(2);
    expect(fake.named('generateMipmap')).toHaveLength(1);
    expect(fake.uniform('uDirect')).toEqual([0]);
    expect(fake.named('bindFramebuffer').at(-1)?.args[1]).toBeNull();
  });

  it('develops the picture in one pass where float targets are missing', async () => {
    const fake = fakeGl({ uniforms: UNIFORMS, floatTargets: false });
    const space = await createSpace(fakeCanvas(fake.gl).canvas);

    space?.resize(1280, 800, AMPLE);
    space?.paint(VIEW, TONES);

    expect(fake.named('drawArrays')).toHaveLength(1);
    expect(fake.named('generateMipmap')).toHaveLength(0);
    expect(fake.uniform('uDirect')).toEqual([1]);
  });

  it('gives the glare up when its target cannot be drawn into', async () => {
    const fake = fakeGl({ uniforms: UNIFORMS, completeTargets: false });
    const space = await createSpace(fakeCanvas(fake.gl).canvas);

    space?.resize(1280, 800, AMPLE);
    space?.paint(VIEW, TONES);

    expect(fake.named('drawArrays')).toHaveLength(1);
    expect(fake.uniform('uDirect')).toEqual([1]);
  });

  it('places the hole where the page measured it, counted from the bottom as the shader does', async () => {
    const fake = fakeGl({ uniforms: UNIFORMS });
    const space = await createSpace(fakeCanvas(fake.gl).canvas);

    space?.resize(1280, 800, AMPLE);
    space?.paint(VIEW, TONES);

    expect(fake.uniform('uHole')).toEqual([640, 500]);
    expect(fake.uniform('uFocal')).toEqual([900]);
    expect(fake.uniform('uSteps')).toEqual([180]);
  });

  it('scales the hole with the picture when it draws fewer pixels', async () => {
    const fake = fakeGl({ uniforms: UNIFORMS });
    const space = await createSpace(fakeCanvas(fake.gl).canvas);

    space?.resize(1280, 800, 256_000);
    space?.paint(VIEW, TONES);

    expect(fake.uniform('uHole')).toEqual([320, 250]);
    expect(fake.uniform('uFocal')).toEqual([450]);
    expect(fake.uniform('uSpan')).toEqual([-1]);
  });
});
