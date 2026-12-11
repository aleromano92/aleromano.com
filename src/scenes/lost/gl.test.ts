import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeGl } from '../../mocks/webgl';
import { buildProgram, buildProgramAside, createTarget, fullScreenTriangle, sizeTarget } from './gl';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('building a shader program', () => {
  it('finds every uniform of a program that links', () => {
    const { gl } = fakeGl({ uniforms: ['uHole', 'uFocal'] });

    const program = buildProgram(gl, 'vertex', 'fragment', ['corner']);

    expect(Object.keys(program?.uniforms ?? {})).toEqual(['uHole', 'uFocal']);
  });

  it('numbers its attributes in the order they are listed', () => {
    const fake = fakeGl();

    buildProgram(fake.gl, 'vertex', 'fragment', ['spot', 'texel', 'shift']);

    expect(fake.named('bindAttribLocation').map((call) => call.args.slice(1))).toEqual([
      [0, 'spot'],
      [1, 'texel'],
      [2, 'shift'],
    ]);
  });

  it('gives nothing back, and says why, when the program does not link', () => {
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { gl } = fakeGl({ links: false });

    expect(buildProgram(gl, 'vertex', 'fragment', [])).toBeNull();
    expect(complaint).toHaveBeenCalledWith('program log', 'shader log', 'shader log');
  });
});

describe('building a program without holding the page up', () => {
  it('is ready at once where the browser cannot compile aside', async () => {
    const { gl } = fakeGl({ uniforms: ['uHole'] });

    const program = await buildProgramAside(gl, 'vertex', 'fragment', []);

    expect(Object.keys(program?.uniforms ?? {})).toEqual(['uHole']);
  });

  it('asks again until the browser has finished, and only then whether it linked', async () => {
    vi.useFakeTimers();
    const fake = fakeGl({ compilesAside: true, pendingChecks: 3 });
    let built: unknown = 'waiting';
    void buildProgramAside(fake.gl, 'vertex', 'fragment', []).then((program) => {
      built = program;
    });

    await vi.advanceTimersByTimeAsync(100);

    expect(built).toBe('waiting');
    expect(fake.named('getProgramParameter').some((call) => call.args[1] === fake.gl.LINK_STATUS)).toBe(false);

    await vi.advanceTimersByTimeAsync(100);

    expect(built).toMatchObject({ uniforms: {} });
  });

  it('gives up when the context is lost meanwhile', async () => {
    vi.useFakeTimers();
    const fake = fakeGl({ compilesAside: true, pendingChecks: 1000 });
    const building = buildProgramAside(fake.gl, 'vertex', 'fragment', []);

    fake.lose();
    await vi.advanceTimersByTimeAsync(100);

    await expect(building).resolves.toBeNull();
  });

  it('gives nothing back when the program does not link in the end', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { gl } = fakeGl({ compilesAside: true, links: false });

    await expect(buildProgramAside(gl, 'vertex', 'fragment', [])).resolves.toBeNull();
  });
});

describe('a float target for the scene', () => {
  it('is allocated once for each size', () => {
    const fake = fakeGl();
    const target = createTarget(fake.gl);

    sizeTarget(fake.gl, target, 640, 400);
    sizeTarget(fake.gl, target, 640, 400);

    expect(fake.named('texImage2D')).toHaveLength(1);

    sizeTarget(fake.gl, target, 320, 200);

    expect(fake.named('texImage2D')).toHaveLength(2);
    expect(target).toMatchObject({ width: 320, height: 200 });
  });

  it('tells whether the browser can draw into it', () => {
    const able = fakeGl();
    const unable = fakeGl({ completeTargets: false });

    expect(sizeTarget(able.gl, createTarget(able.gl), 640, 400)).toBe(true);
    expect(sizeTarget(unable.gl, createTarget(unable.gl), 640, 400)).toBe(false);
  });

  it('leaves the screen as the place to draw afterwards', () => {
    const fake = fakeGl();

    sizeTarget(fake.gl, createTarget(fake.gl), 640, 400);

    expect(fake.named('bindFramebuffer').at(-1)?.args[1]).toBeNull();
  });
});

describe('the triangle that covers the view', () => {
  it('has three corners that reach past the edges', () => {
    const fake = fakeGl();

    fullScreenTriangle(fake.gl);

    expect(Array.from(fake.named('bufferData')[0].args[1] as Float32Array)).toEqual([-1, -1, 3, -1, -1, 3]);
  });
});
