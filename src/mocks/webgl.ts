export interface FakeGlOptions {
  links?: boolean;
  compilesAside?: boolean;
  pendingChecks?: number;
  floatTargets?: boolean;
  completeTargets?: boolean;
  uniforms?: readonly string[];
}

export interface GlCall {
  name: string;
  args: readonly unknown[];
}

export interface FakeGl {
  gl: WebGL2RenderingContext;
  calls: GlCall[];
  named(name: string): GlCall[];
  uniform(name: string): readonly unknown[] | undefined;
  lose(): void;
}

export interface FakeCanvas {
  canvas: HTMLCanvasElement;
  asked: unknown[];
}

const COMPLETION_STATUS = 0x91b1;

type Answer = (...args: unknown[]) => unknown;

function isNamed(value: unknown, name: string): boolean {
  return typeof value === 'object' && value !== null && 'name' in value && value.name === name;
}

export function fakeGl(options: FakeGlOptions = {}): FakeGl {
  const { links = true, compilesAside = false, floatTargets = true, completeTargets = true, uniforms = [] } = options;
  let pending = options.pendingChecks ?? 0;
  let lost = false;
  const calls: GlCall[] = [];
  const constants = new Map<string, number>();
  const constant = (name: string): number => {
    const known = constants.get(name) ?? constants.size + 1;
    constants.set(name, known);
    return known;
  };
  const extensions: Record<string, unknown> = {
    KHR_parallel_shader_compile: compilesAside ? { COMPLETION_STATUS_KHR: COMPLETION_STATUS } : null,
    EXT_color_buffer_float: floatTargets ? {} : null,
  };
  const answers: Record<string, Answer> = {
    getExtension: (name) => extensions[String(name)] ?? null,
    getProgramParameter: (_program, parameter) => {
      if (parameter === COMPLETION_STATUS) return pending-- <= 0;
      return parameter === constant('LINK_STATUS') ? links : uniforms.length;
    },
    getShaderParameter: () => true,
    getShaderInfoLog: () => 'shader log',
    getProgramInfoLog: () => 'program log',
    getActiveUniform: (_program, index) => ({ name: uniforms[Number(index)] }),
    getUniformLocation: (_program, name) => ({ name }),
    checkFramebufferStatus: () => (completeTargets ? constant('FRAMEBUFFER_COMPLETE') : 0),
    isContextLost: () => lost,
  };
  const handler: ProxyHandler<object> = {
    get: (_target, property) => {
      const name = String(property);
      if (name === name.toUpperCase()) return constant(name);
      return (...args: unknown[]) => {
        calls.push({ name, args });
        const answer = answers[name];
        if (answer) return answer(...args);
        return name.startsWith('create') ? { made: name } : undefined;
      };
    },
  };
  return {
    gl: new Proxy({}, handler) as WebGL2RenderingContext,
    calls,
    named: (name) => calls.filter((call) => call.name === name),
    uniform: (name) =>
      calls
        .filter((call) => call.name.startsWith('uniform') && isNamed(call.args[0], name))
        .at(-1)
        ?.args.slice(1),
    lose: () => {
      lost = true;
    },
  };
}

export function fakeCanvas(gl: WebGL2RenderingContext | null): FakeCanvas {
  const asked: unknown[] = [];
  const canvas = {
    width: 0,
    height: 0,
    getContext: (...args: unknown[]) => {
      asked.push(args);
      return gl;
    },
  };
  return { canvas: canvas as unknown as HTMLCanvasElement, asked };
}
