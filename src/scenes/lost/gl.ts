export type Uniforms = Record<string, WebGLUniformLocation | null>;

export interface Program {
  handle: WebGLProgram;
  uniforms: Uniforms;
}

interface Linking {
  handle: WebGLProgram;
  shaders: readonly WebGLShader[];
}

const ASKS_AGAIN_AFTER = 40;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string, attributes: readonly string[]): Linking | null {
  const vertexShader = compile(gl, gl.VERTEX_SHADER, vertex);
  const fragmentShader = compile(gl, gl.FRAGMENT_SHADER, fragment);
  const handle = gl.createProgram();
  if (!vertexShader || !fragmentShader || !handle) return null;
  gl.attachShader(handle, vertexShader);
  gl.attachShader(handle, fragmentShader);
  attributes.forEach((name, index) => gl.bindAttribLocation(handle, index, name));
  gl.linkProgram(handle);
  return { handle, shaders: [vertexShader, fragmentShader] };
}

function linked(gl: WebGL2RenderingContext, linking: Linking): Program | null {
  const { handle } = linking;
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(handle), ...linking.shaders.map((shader) => gl.getShaderInfoLog(shader)));
    return null;
  }
  const uniforms: Uniforms = {};
  const count: number = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS);
  for (let index = 0; index < count; index++) {
    const name = gl.getActiveUniform(handle, index)?.name;
    if (name) uniforms[name] = gl.getUniformLocation(handle, name);
  }
  return { handle, uniforms };
}

export function buildProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string, attributes: readonly string[]): Program | null {
  const linking = link(gl, vertex, fragment, attributes);
  return linking && linked(gl, linking);
}

export function buildProgramAside(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
  attributes: readonly string[],
): Promise<Program | null> {
  const aside = gl.getExtension('KHR_parallel_shader_compile');
  const linking = link(gl, vertex, fragment, attributes);
  if (!linking) return Promise.resolve(null);
  return new Promise((resolve) => {
    const ask = (): void => {
      if (gl.isContextLost()) resolve(null);
      else if (aside && !gl.getProgramParameter(linking.handle, aside.COMPLETION_STATUS_KHR)) setTimeout(ask, ASKS_AGAIN_AFTER);
      else resolve(linked(gl, linking));
    };
    ask();
  });
}

export function fullScreenTriangle(gl: WebGL2RenderingContext): WebGLVertexArrayObject | null {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return array;
}

export interface Target {
  frame: WebGLFramebuffer | null;
  texture: WebGLTexture | null;
  width: number;
  height: number;
}

export function createTarget(gl: WebGL2RenderingContext): Target {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { frame: gl.createFramebuffer(), texture, width: 0, height: 0 };
}

export function sizeTarget(gl: WebGL2RenderingContext, target: Target, width: number, height: number): boolean {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
  if (target.width !== width || target.height !== height) {
    target.width = width;
    target.height = height;
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  }
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return complete;
}
