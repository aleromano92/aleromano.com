import { canvasScale } from '../canvas';
import { buildProgram, buildProgramAside, createTarget, fullScreenTriangle, sizeTarget, type Program, type Target } from './gl';
import { CORNER_VERTEX, GLARE_FRAGMENT, SPACE_FRAGMENT } from './shaders';

export type Tone = readonly [number, number, number];

export interface SpaceTones {
  void: Tone;
  hot: Tone;
  body: Tone;
  edge: Tone;
  haze: Tone;
  star: Tone;
}

export interface SpaceView {
  holeX: number;
  holeY: number;
  focal: number;
  cameraRadius: number;
  latitude: number;
  roll: number;
  time: number;
  skyTurn: number;
  flare: number;
  exposure: number;
  steps: number;
}

export interface Space {
  resize(width: number, height: number, pixelBudget: number): void;
  paint(view: SpaceView, tones: SpaceTones): void;
  lost(): boolean;
}

interface Glare {
  program: Program;
  target: Target;
}

const GAMMA = 2.2;
const POINT_SPREAD = 0.75;
const SHARPEST_POINT = 0.3;

export function linearTone(token: string): Tone {
  const [red = 0, green = 0, blue = 0] = token.split(',').map((part) => (Number(part) / 255) ** GAMMA);
  return [red, green, blue];
}

function setTones(gl: WebGL2RenderingContext, program: Program, tones: SpaceTones): void {
  gl.uniform3fv(program.uniforms.uVoid, tones.void);
  gl.uniform3fv(program.uniforms.uHot, tones.hot);
  gl.uniform3fv(program.uniforms.uBody, tones.body);
  gl.uniform3fv(program.uniforms.uEdge, tones.edge);
  gl.uniform3fv(program.uniforms.uHaze, tones.haze);
  gl.uniform3fv(program.uniforms.uStar, tones.star);
}

function createGlare(gl: WebGL2RenderingContext): Glare | null {
  if (!gl.getExtension('EXT_color_buffer_float')) return null;
  const program = buildProgram(gl, CORNER_VERTEX, GLARE_FRAGMENT, ['corner']);
  return program && { program, target: createTarget(gl) };
}

function develop(gl: WebGL2RenderingContext, glare: Glare, view: SpaceView, tones: SpaceTones, scale: number): void {
  const { uniforms } = glare.program;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(glare.program.handle);
  gl.bindTexture(gl.TEXTURE_2D, glare.target.texture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(uniforms.uScene, 0);
  gl.uniform2f(uniforms.uTexel, 1 / glare.target.width, 1 / glare.target.height);
  gl.uniform1f(uniforms.uSpan, Math.log2(scale));
  gl.uniform1f(uniforms.uExposure, view.exposure);
  gl.uniform3fv(uniforms.uVoid, tones.void);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

export async function createSpace(canvas: HTMLCanvasElement): Promise<Space | null> {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const program = await buildProgramAside(gl, CORNER_VERTEX, SPACE_FRAGMENT, ['corner']);
  const triangle = fullScreenTriangle(gl);
  if (!program || !triangle) return null;
  let glare = createGlare(gl);
  let scale = 1;
  let cssHeight = 0;

  return {
    resize(width, height, pixelBudget) {
      scale = canvasScale(width, height, pixelBudget, window.devicePixelRatio);
      cssHeight = height;
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      if (glare && !sizeTarget(gl, glare.target, canvas.width, canvas.height)) glare = null;
    },

    paint(view, tones) {
      const { uniforms } = program;
      gl.bindFramebuffer(gl.FRAMEBUFFER, glare ? glare.target.frame : null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program.handle);
      gl.uniform2f(uniforms.uHole, view.holeX * scale, (cssHeight - view.holeY) * scale);
      gl.uniform1f(uniforms.uFocal, view.focal * scale);
      gl.uniform1f(uniforms.uCamera, view.cameraRadius);
      gl.uniform2f(uniforms.uLatitude, Math.sin(view.latitude), Math.cos(view.latitude));
      gl.uniform2f(uniforms.uRoll, Math.sin(view.roll), Math.cos(view.roll));
      gl.uniform1f(uniforms.uTime, view.time);
      gl.uniform1f(uniforms.uSkyTurn, view.skyTurn);
      gl.uniform1f(uniforms.uFlare, view.flare);
      gl.uniform1f(uniforms.uExposure, view.exposure);
      gl.uniform1f(uniforms.uDirect, glare ? 0 : 1);
      gl.uniform1f(uniforms.uPoint, Math.max(SHARPEST_POINT, (POINT_SPREAD * scale) ** 2));
      gl.uniform1i(uniforms.uSteps, view.steps);
      setTones(gl, program, tones);
      gl.bindVertexArray(triangle);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (glare) develop(gl, glare, view, tones, scale);
    },

    lost() {
      return gl.isContextLost();
    },
  };
}
