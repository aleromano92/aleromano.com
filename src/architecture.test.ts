import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { parseSync } from 'rolldown/utils';
import { parse as parseAstro } from '@astrojs/compiler-rs';

const SRC = import.meta.dirname;
const WORKFLOWS = path.join(SRC, '..', '.github', 'workflows');

function pullRequestPathFilters(file: string): string[] {
  const workflow = parse(readFileSync(file, 'utf8')) as { on?: unknown };
  if (typeof workflow.on !== 'object' || workflow.on === null) return [];
  const triggers = workflow.on as Record<string, unknown>;
  return ['pull_request', 'pull_request_target'].flatMap((event) => {
    const trigger = triggers[event];
    if (typeof trigger !== 'object' || trigger === null) return [];
    return ['paths', 'paths-ignore'].filter((key) => key in trigger).map((key) => `on.${event}.${key}`);
  });
}

function nodeMajorsInWorkflows(): string[] {
  return readdirSync(WORKFLOWS)
    .filter((file) => /\.ya?ml$/.test(file))
    .flatMap((file) =>
      [...readFileSync(path.join(WORKFLOWS, file), 'utf8').matchAll(/node-version:\s*['"]?(\d+)/g)].map((match) => `${file}: ${match[1]}`),
    );
}

function sourceFiles(dir: string, exts = ['.ts', '.astro']): string[] {
  const root = path.join(SRC, dir);
  let entries: string[];
  try {
    entries = readdirSync(root, { recursive: true }) as string[];
  } catch {
    return [];
  }
  return entries
    .filter((e) => exts.includes(path.extname(e)))
    .filter((e) => !e.endsWith('.test.ts') && !e.endsWith('.d.ts'))
    .map((e) => path.join(root, e));
}

const MODULE_REFERENCES = new Set([
  'ImportDeclaration',
  'ExportNamedDeclaration',
  'ExportAllDeclaration',
  'ImportExpression',
  'TSImportType',
]);

type AstNode = { type?: string; source?: { type?: string; value?: unknown } | null };

function moduleReference(node: AstNode): string[] {
  if (!node.type || !MODULE_REFERENCES.has(node.type)) return [];
  const source = node.source;
  return source?.type === 'Literal' && typeof source.value === 'string' ? [source.value] : [];
}

function collectModuleReferences(node: unknown, found: string[]): string[] {
  if (Array.isArray(node)) {
    for (const child of node) collectModuleReferences(child, found);
  } else if (node && typeof node === 'object') {
    found.push(...moduleReference(node as AstNode));
    for (const value of Object.values(node)) collectModuleReferences(value, found);
  }
  return found;
}

function parseModule(file: string, source: string): unknown {
  if (file.endsWith('.astro')) return parseAstro(source).ast;
  const { program, errors } = parseSync(file, source);
  if (errors.length > 0) throw new Error(`${file} does not parse: ${errors[0].message}`);
  return program;
}

function moduleSpecifiers(file: string, source: string): string[] {
  return collectModuleReferences(parseModule(file, source), []);
}

function importSpecifiers(file: string): string[] {
  return moduleSpecifiers(file, readFileSync(file, 'utf8'));
}

function resolveLocal(fromFile: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  return path.resolve(path.dirname(fromFile), spec);
}

const PAGES = path.join(SRC, 'pages');
const COMPONENTS = path.join(SRC, 'components');
const COMPONENT_PAGES = path.join(COMPONENTS, 'pages');
const DATABASE = path.join(SRC, 'utils', 'database');

const isUnder = (target: string, dir: string) => target === dir || target.startsWith(dir + path.sep);

const PRIMITIVES = path.join(COMPONENTS, 'ui');

function rawControls(astroSource: string): string[] {
  const markup = astroSource.replace(/^---\n[\s\S]*?\n---/, '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  return [...new Set([...markup.matchAll(/<(button|dialog|input|textarea|select)\b/g)].map((match) => match[1]))];
}

function hasStyleBlock(astroSource: string): boolean {
  return /<style\b/.test(astroSource.replace(/^---\n[\s\S]*?\n---/, ''));
}

function selfHostedJobRisks(workflowYaml: string): string[] {
  const workflow = parse(workflowYaml) as { on?: unknown; jobs?: Record<string, Record<string, unknown>> };
  const on = workflow.on;
  const triggers = typeof on === 'string' ? [on] : Array.isArray(on) ? on.map(String) : Object.keys(on ?? {});
  const pullRequestTriggers = triggers.filter((trigger) => trigger.startsWith('pull_request'));
  return Object.entries(workflow.jobs ?? {}).flatMap(([id, job]) => {
    const selfHosted = [job['runs-on']].flat().some((label) => String(label).includes('self-hosted'));
    if (!selfHosted) return [];
    const risks = pullRequestTriggers.map((trigger) => `jobs.${id} runs on a self-hosted runner in a workflow triggered by ${trigger}`);
    if (/\bsecrets\b/.test(JSON.stringify(job))) risks.push(`jobs.${id} reads secrets on a self-hosted runner`);
    return risks;
  });
}

type ComposeService = { volumes?: unknown[]; labels?: Record<string, unknown>; depends_on?: unknown };

function configHashVariable(service: string): string {
  return `${service.toUpperCase().replaceAll('-', '_')}_CONFIG_SHA`;
}

function holdsRepositoryFiles(root: string, mount: string): boolean {
  const listed = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', mount], { cwd: root, encoding: 'utf8' });
  if (listed.status !== 0) throw new Error(`git ls-files failed for ${mount}: ${listed.stderr}`);
  return listed.stdout.trim() !== '';
}

function unhashedConfigMounts(composeYaml: string, deployScript: string, isInRepository: (mount: string) => boolean): string[] {
  const compose = parse(composeYaml) as { services?: Record<string, ComposeService> };
  return Object.entries(compose.services ?? {}).flatMap(([name, service]) => {
    const mounts = (service.volumes ?? [])
      .map((volume) => String(volume).split(':')[0])
      .filter((source) => source.startsWith('./'))
      .map((source) => source.slice(2))
      .filter(isInRepository);
    if (mounts.length === 0) return [];
    const variable = configHashVariable(name);
    const gaps: string[] = [];
    if (service.labels?.['config-sha'] !== `\${${variable}:-}`) gaps.push(`${name}: no config-sha label reading ${variable}`);
    const hashed = new RegExp(`${variable}=\\$\\(config_sha ([^)]+)\\)`).exec(deployScript)?.[1].split(/\s+/) ?? [];
    gaps.push(...mounts.filter((mount) => !hashed.includes(mount)).map((mount) => `${name}: the deploy does not hash ${mount}`));
    return gaps;
  });
}

function serviceDependencies(composeYamls: readonly string[]): string[] {
  return composeYamls.flatMap((composeYaml) => {
    const compose = parse(composeYaml) as { services?: Record<string, ComposeService> };
    return Object.entries(compose.services ?? {}).flatMap(([name, service]) => {
      const declared = service.depends_on ?? [];
      const dependencies = Array.isArray(declared) ? declared.map(String) : Object.keys(declared);
      return dependencies.map((dependency) => `${name} depends on ${dependency}`);
    });
  });
}

describe('serviceDependencies', () => {
  it('finds none in services that only share a network', () => {
    expect(serviceDependencies(['services:\n  app:\n    image: app\n  nginx:\n    image: nginx\n'])).toEqual([]);
  });

  it('names a dependency written as a list, in any of the files', () => {
    const base = 'services:\n  nginx:\n    depends_on:\n      - app\n';
    const production = 'services:\n  grafana:\n    depends_on:\n      - loki\n      - tempo\n';

    expect(serviceDependencies([base, production])).toEqual(['nginx depends on app', 'grafana depends on loki', 'grafana depends on tempo']);
  });

  it('names a dependency written with a condition', () => {
    const compose = 'services:\n  nginx:\n    depends_on:\n      app:\n        condition: service_healthy\n';

    expect(serviceDependencies([compose])).toEqual(['nginx depends on app']);
  });
});

describe('unhashedConfigMounts', () => {
  const compose = (labels: string) =>
    `services:\n  otel-collector:\n${labels}    volumes:\n      - ./observability/otel/collector.yml:/etc/config.yml:ro\n      - ./acme-challenge:/var/www\n      - data:/data\n`;
  const label = '    labels:\n      config-sha: ${OTEL_COLLECTOR_CONFIG_SHA:-}\n';
  const deploy = 'echo "OTEL_COLLECTOR_CONFIG_SHA=$(config_sha observability/otel/collector.yml)" >> .env';
  const tracked = (mount: string) => mount.startsWith('observability/');

  it('accepts a service whose mounted config is hashed into its label', () => {
    expect(unhashedConfigMounts(compose(label), deploy, tracked)).toEqual([]);
  });

  it('flags a service that mounts config without the label', () => {
    expect(unhashedConfigMounts(compose(''), deploy, tracked)).toEqual(['otel-collector: no config-sha label reading OTEL_COLLECTOR_CONFIG_SHA']);
  });

  it('flags a mounted file the deploy leaves out of the hash', () => {
    expect(unhashedConfigMounts(compose(label), 'echo "OTEL_COLLECTOR_CONFIG_SHA=$(config_sha observability/otel)"', tracked)).toEqual([
      'otel-collector: the deploy does not hash observability/otel/collector.yml',
    ]);
  });

  it('ignores volumes and host directories that are not in the repository', () => {
    expect(unhashedConfigMounts(compose(''), '', () => false)).toEqual([]);
  });
});

describe('selfHostedJobRisks', () => {
  const job = (body: string) => `on:\n  schedule:\n    - cron: '0 5 * * 2'\njobs:\n  home:\n${body}`;

  it('accepts a secret-free self-hosted job on a scheduled workflow', () => {
    expect(selfHostedJobRisks(job('    runs-on: [self-hosted, picks-home]\n    steps:\n      - run: echo hi\n'))).toEqual([]);
  });

  it('flags a self-hosted job that reads a secret', () => {
    const yaml = job('    runs-on: [self-hosted, picks-home]\n    steps:\n      - env:\n          TOKEN: ${{ secrets.PAT }}\n        run: echo hi\n');
    expect(selfHostedJobRisks(yaml)).toEqual(['jobs.home reads secrets on a self-hosted runner']);
  });

  it('flags a self-hosted job in a workflow that pull requests can trigger', () => {
    const yaml = 'on: [push, pull_request_target]\njobs:\n  home:\n    runs-on: self-hosted\n    steps:\n      - run: echo hi\n';
    expect(selfHostedJobRisks(yaml)).toEqual(['jobs.home runs on a self-hosted runner in a workflow triggered by pull_request_target']);
  });

  it('treats a runs-on expression that can pick self-hosted as self-hosted', () => {
    const yaml = job("    runs-on: ${{ inputs.where == 'home' && 'self-hosted' || 'ubuntu-latest' }}\n    steps:\n      - run: echo ${{ secrets.X }}\n");
    expect(selfHostedJobRisks(yaml)).toEqual(['jobs.home reads secrets on a self-hosted runner']);
  });

  it('ignores GitHub-hosted jobs, secrets or not', () => {
    expect(selfHostedJobRisks('on: pull_request\njobs:\n  ci:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo ${{ secrets.X }}\n')).toEqual([]);
  });
});

describe('moduleSpecifiers', () => {
  it('finds static imports, re-exports, side-effect imports, dynamic imports and import types', () => {
    const source = [
      "import a from './a';",
      "import type { B } from './b';",
      "import './c';",
      "export { d } from './d';",
      "export * from './e';",
      "const f = await import('./f');",
      "type G = typeof import('./g');",
    ].join('\n');
    expect(moduleSpecifiers('x.ts', source)).toEqual(['./a', './b', './c', './d', './e', './f', './g']);
  });

  it('reads a multi-line import whose inline comment holds a quote', () => {
    const source = ["import {", "  a, // the 'main' one", "  b,", "} from './pages/x';"].join('\n');
    expect(moduleSpecifiers('x.ts', source)).toEqual(['./pages/x']);
  });

  it('ignores import statements written inside strings', () => {
    const source = "const snippet = `import a from './pages/x'`;\nconst other = \"export * from './pages/y'\";";
    expect(moduleSpecifiers('x.ts', source)).toEqual([]);
  });

  it('reads the frontmatter and the scripts of an Astro component', () => {
    const source = [
      '---',
      "import Base from '../components/pages/BaseAbout.astro';",
      "const hint = \"import x from './not-an-import'\";",
      '---',
      '<Base />',
      "<script>import { track } from '../utils/analytics';</script>",
    ].join('\n');
    expect(moduleSpecifiers('x.astro', source)).toEqual(['../components/pages/BaseAbout.astro', '../utils/analytics']);
  });

  it('fails loudly on a file it cannot parse instead of seeing no imports', () => {
    expect(() => moduleSpecifiers('x.ts', "import a from './a'\nconst = ;")).toThrow(/does not parse/);
  });
});

describe('rawControls', () => {
  it('finds form controls and dialogs written as markup', () => {
    expect(rawControls('---\nconst a = 1;\n---\n<form><input name="q" /><button>Go</button></form>')).toEqual(['input', 'button']);
    expect(rawControls('<dialog open><textarea></textarea><select></select></dialog>')).toEqual(['dialog', 'textarea', 'select']);
  });

  it('accepts Primitives, and ignores code in the frontmatter and in scripts', () => {
    const source = [
      '---',
      "const hint = '<button>';",
      '---',
      '<Button>Go</Button><Dialog /><ButtonGroup />',
      "<script>document.querySelector('button'); const markup = '<input>';</script>",
    ].join('\n');
    expect(rawControls(source)).toEqual([]);
  });
});

describe('hasStyleBlock', () => {
  it('sees a style block in the markup, not the word in the frontmatter', () => {
    expect(hasStyleBlock('---\nconst a = 1;\n---\n<p>x</p>\n<style>p { margin: 0; }</style>')).toBe(true);
    expect(hasStyleBlock('<style is:global>p { margin: 0; }</style>')).toBe(true);
    expect(hasStyleBlock("---\nconst note = '<style>';\n---\n<p>x</p>")).toBe(false);
  });
});

describe('architectural fitness functions', () => {
  it('R1: components must not import from pages (pages depend on components, not vice versa)', () => {
    const violations: string[] = [];
    for (const file of sourceFiles('components')) {
      for (const spec of importSpecifiers(file)) {
        const resolved = resolveLocal(file, spec);
        if (resolved && isUnder(resolved, PAGES)) {
          violations.push(`${path.relative(SRC, file)} imports '${spec}'`);
        }
      }
    }
    expect(violations, `Components must not depend on pages:\n${violations.join('\n')}`).toEqual([]);
  });

  it('R2: better-sqlite3 may only be imported inside src/utils/database', () => {
    const violations: string[] = [];
    for (const file of sourceFiles('.')) {
      if (isUnder(file, DATABASE)) continue;
      if (importSpecifiers(file).includes('better-sqlite3')) {
        violations.push(path.relative(SRC, file));
      }
    }
    expect(
      violations,
      `Raw DB driver must stay encapsulated in src/utils/database:\n${violations.join('\n')}`
    ).toEqual([]);
  });

  it('R3: every Italian page delegates to a components/pages/Base* shell', () => {
    const violations: string[] = [];
    for (const file of sourceFiles('pages/it', ['.astro'])) {
      const delegates = importSpecifiers(file).some((s) => /components\/pages\/Base/.test(s));
      if (!delegates) violations.push(path.relative(SRC, file));
    }
    expect(
      violations,
      `Italian pages must reuse a Base* page shell (no duplicated markup):\n${violations.join('\n')}`
    ).toEqual([]);
  });

  it('R4: utils must not import from components or pages (utils is a leaf layer)', () => {
    const violations: string[] = [];
    for (const file of sourceFiles('utils')) {
      for (const spec of importSpecifiers(file)) {
        const resolved = resolveLocal(file, spec);
        if (resolved && (isUnder(resolved, COMPONENTS) || isUnder(resolved, PAGES))) {
          violations.push(`${path.relative(SRC, file)} imports '${spec}'`);
        }
      }
    }
    expect(violations, `Utils must not depend on UI layers:\n${violations.join('\n')}`).toEqual([]);
  });

  it('R5: middleware still references the /admin prefix (structural canary)', () => {
    const middleware = readFileSync(path.join(SRC, 'middleware.ts'), 'utf8');
    expect(middleware, 'middleware.ts must reference /admin routes').toMatch(/['"`]\/admin/);
  });

  it('R6: workflows triggered by pull requests run on every PR, so their required checks always report', () => {
    const workflows = readdirSync(WORKFLOWS).filter((file) => /\.ya?ml$/.test(file));
    expect(workflows.length).toBeGreaterThan(0);
    const offenders = workflows.flatMap((file) =>
      pullRequestPathFilters(path.join(WORKFLOWS, file)).map((filter) => `${file}: ${filter}`),
    );
    expect(offenders).toEqual([]);
  });

  it('R7: self-hosted runners get no secrets and no pull-request code (the repo is public)', () => {
    const workflows = readdirSync(WORKFLOWS).filter((file) => /\.ya?ml$/.test(file));
    const risks = workflows.flatMap((file) =>
      selfHostedJobRisks(readFileSync(path.join(WORKFLOWS, file), 'utf8')).map((risk) => `${file}: ${risk}`),
    );
    expect(risks).toEqual([]);
  });

  it('R8: every workflow runs the Node major the Dockerfile ships, so tests run on what production runs', () => {
    const dockerfile = readFileSync(path.join(SRC, '..', 'Dockerfile'), 'utf8');
    const shipped = /^FROM\s+\S*node:(\d+)/m.exec(dockerfile)?.[1];
    expect(shipped, 'the Dockerfile must name a Node base image').toBeDefined();
    const majors = nodeMajorsInWorkflows();
    expect(majors.length).toBeGreaterThan(0);
    expect(majors.filter((entry) => !entry.endsWith(`: ${shipped}`))).toEqual([]);
  });

  it('R11: every config file a production service mounts from the repository is hashed into its config-sha label, so a deploy that recreates only what changed still applies it', () => {
    const root = path.join(SRC, '..');
    const compose = readFileSync(path.join(root, 'docker-compose.prod.yml'), 'utf8');
    const deploy = readFileSync(path.join(WORKFLOWS, 'deploy.yml'), 'utf8');
    expect(deploy).toMatch(/up -d --remove-orphans/);
    expect(deploy).not.toMatch(/docker-compose[^\n]* down\b/);
    expect(unhashedConfigMounts(compose, deploy, (mount) => holdsRepositoryFiles(root, mount))).toEqual([]);
  });

  it('R12: no production service depends on another, so recreating one never stops another, and unused images go only after the new containers are verified', () => {
    const root = path.join(SRC, '..');
    const production = ['docker-compose.yml', 'docker-compose.prod.yml'].map((file) => readFileSync(path.join(root, file), 'utf8'));
    const deploy = readFileSync(path.join(WORKFLOWS, 'deploy.yml'), 'utf8');
    expect(serviceDependencies(production)).toEqual([]);
    expect(deploy.match(/docker image prune[^\n]*/g)).toEqual(['docker image prune -af']);
    expect(deploy.indexOf('docker image prune -af')).toBeGreaterThan(deploy.indexOf('Deployment verification successful'));
  });

  it('R9: raw form controls and dialogs live only in components/ui; everything else composes Primitives', () => {
    const violations = sourceFiles('.', ['.astro'])
      .filter((file) => !isUnder(file, PRIMITIVES))
      .flatMap((file) => rawControls(readFileSync(file, 'utf8')).map((tag) => `${path.relative(SRC, file)}: <${tag}>`));
    expect(violations, `Use a Primitive from src/components/ui instead:\n${violations.join('\n')}`).toEqual([]);
  });

  it('R10: pages carry no style block; styles live with components and use Tokens', () => {
    const violations = sourceFiles('pages', ['.astro'])
      .filter((file) => hasStyleBlock(readFileSync(file, 'utf8')))
      .map((file) => path.relative(SRC, file));
    expect(violations, `Move these styles next to a component:\n${violations.join('\n')}`).toEqual([]);
  });

  it('sanity: the rule scanners actually see source files', () => {
    expect(sourceFiles('components').length).toBeGreaterThan(0);
    expect(sourceFiles('utils').length).toBeGreaterThan(0);
    expect(sourceFiles('pages/it', ['.astro']).length).toBeGreaterThan(0);
    expect(sourceFiles('components/ui', ['.astro']).length).toBeGreaterThan(0);
    expect(sourceFiles('pages', ['.astro']).length).toBeGreaterThan(0);
    expect(COMPONENT_PAGES).toContain('components');
  });
});
