import type { Batch } from './debris';
import { buildProgram } from './gl';
import { DEBRIS_FRAGMENT, DEBRIS_VERTEX } from './shaders';

const SHARPEST = 2;

export type Tint = readonly [number, number, number];

export interface Veil {
  resize(width: number, height: number): void;
  refresh(atlas: HTMLCanvasElement): void;
  paint(batch: Batch, holeX: number, holeY: number, burn: Tint, hot: Tint): void;
  wipe(): void;
}

export function plainTint(token: string): Tint {
  const [red = 0, green = 0, blue = 0] = token.split(',').map((part) => Number(part) / 255);
  return [red, green, blue];
}

function feed(gl: WebGL2RenderingContext, slot: number, size: number): WebGLBuffer | null {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0);
  return buffer;
}

export function createVeil(canvas: HTMLCanvasElement): Veil | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false });
  if (!gl) return null;
  const program = buildProgram(gl, DEBRIS_VERTEX, DEBRIS_FRAGMENT, ['spot', 'texel', 'shift']);
  if (!program) return null;
  const mesh = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  const spots = feed(gl, 0, 2);
  const texels = feed(gl, 1, 2);
  const shifts = feed(gl, 2, 1);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corners);
  gl.bindVertexArray(null);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  let width = 1;
  let height = 1;
  let drawn = false;

  const load = (buffer: WebGLBuffer | null, data: Float32Array, length: number): void => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, length), gl.DYNAMIC_DRAW);
  };

  return {
    resize(nextWidth, nextHeight) {
      const scale = Math.min(window.devicePixelRatio || 1, SHARPEST);
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    refresh(atlas) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
    },

    paint(batch, holeX, holeY, burn, hot) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      drawn = batch.corners > 0;
      if (!drawn) return;
      gl.useProgram(program.handle);
      gl.uniform2f(program.uniforms.uHole, holeX, holeY);
      gl.uniform2f(program.uniforms.uView, width, height);
      gl.uniform3fv(program.uniforms.uBurn, burn);
      gl.uniform3fv(program.uniforms.uHot, hot);
      gl.uniform1i(program.uniforms.uAtlas, 0);
      gl.bindVertexArray(mesh);
      load(spots, batch.spots, batch.vertices * 2);
      load(texels, batch.texels, batch.vertices * 2);
      load(shifts, batch.shifts, batch.vertices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, batch.indices.subarray(0, batch.corners), gl.DYNAMIC_DRAW);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.drawElements(gl.TRIANGLES, batch.corners, gl.UNSIGNED_INT, 0);
      gl.bindVertexArray(null);
    },

    wipe() {
      if (!drawn) return;
      drawn = false;
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
  };
}
