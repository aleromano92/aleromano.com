import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkAstro, checkCss, checkScript, checkThemeParity } from './design-system/checker.ts';
import { scan } from './design-system/scan.ts';

const ROOT = process.cwd();
const LEGACY_FILE = path.join(ROOT, 'src/design-system/legacy.json');
const legacy: string[] = JSON.parse(readFileSync(LEGACY_FILE, 'utf8'));

function rulesBroken(css: string): string[] {
  return checkCss('sample.css', css).map((violation) => violation.rule);
}

describe('design system gate: declarations', () => {
  it.each([
    ['color-literal', '.a { color: #fff; }', '.a { color: var(--ink); }'],
    ['color-literal', '.a { background: oklch(0.5 0.1 20); }', '.a { background: var(--bg); }'],
    ['color-literal', '.a { border-color: white; }', '.a { border-color: transparent; }'],
    ['font-token', '.a { font: 700 1rem/1.2 serif; }', '.a { font: var(--text-body); }'],
    ['font-size-token', '.a { font-size: 1.25rem; }', '.a { font-size: var(--fs-300); }'],
    ['font-family-token', ".a { font-family: 'Fraunces'; }", '.a { font-family: var(--font-display); }'],
    ['tracking-token', '.a { letter-spacing: 0.04em; }', '.a { letter-spacing: var(--track-label); }'],
    ['spacing-token', '.a { margin: 12px; }', '.a { margin: var(--sp-12) 0 auto; }'],
    ['spacing-token', '.a { gap: 1rem; }', '.a { gap: 0.5em; }'],
    ['spacing-token', '.a { top: calc(2rem + 1px); }', '.a { top: calc(var(--hd-h) + var(--sp-8)); }'],
    ['radius-token', '.a { border-radius: 8px; }', '.a { border-radius: var(--r-sm); }'],
    ['radius-token', '.a { border-top-left-radius: 0.5rem; }', '.a { border-radius: 50%; }'],
    ['border-width-token', '.a { border: 1px solid var(--line); }', '.a { border: var(--bw-1) solid var(--line); }'],
    ['border-width-token', '.a { outline-offset: 3px; }', '.a { outline-offset: var(--bw-3); }'],
    ['motion-token', '.a { transition: color 0.2s; }', '.a { transition: color var(--dur) var(--ease); }'],
    ['motion-token', '.a { animation: spin var(--dur) ease-in-out; }', '.a { animation: spin var(--dur) linear; }'],
    ['layer-token', '.a { z-index: 100; }', '.a { z-index: 2; }'],
    ['shadow-token', '.a { box-shadow: 0 2px 8px var(--shadow); }', '.a { box-shadow: var(--elev-1); }'],
    ['custom-property-literal', '.a { --gutter: 1.5rem; }', '.a { --gutter: var(--sp-24); }'],
    ['custom-property-literal', '.a { --speed: 300ms; }', '.a { --speed: var(--dur); }'],
  ])('%s: rejects a raw value and accepts a Token', (rule, bad, good) => {
    expect(rulesBroken(bad)).toContain(rule);
    expect(rulesBroken(good)).toEqual([]);
  });

  it('names the file, the selector and the declaration', () => {
    expect(checkCss('src/x.css', '.card:hover { margin: 12px; }')).toEqual([
      { file: 'src/x.css', rule: 'spacing-token', where: '.card:hover', declaration: 'margin: 12px' },
    ]);
  });

  it('ignores comments and !important', () => {
    expect(rulesBroken('/* color: #fff */ .a { display: none !important; }')).toEqual([]);
  });

  it('checks declarations inside media queries', () => {
    expect(rulesBroken('@media (max-width: 58rem) { .a { padding: 4px; } }')).toEqual(['spacing-token']);
  });
});

describe('design system gate: breakpoints', () => {
  it('accepts only the listed widths', () => {
    expect(rulesBroken('@media (max-width: 58rem) { .a { display: none; } }')).toEqual([]);
    expect(rulesBroken('@media (max-width: 768px) { .a { display: none; } }')).toEqual(['breakpoint']);
    expect(rulesBroken('@media (min-width: 40rem) and (max-width: 60rem) { .a { display: none; } }')).toEqual([
      'breakpoint',
    ]);
  });
});

describe('design system gate: scripts', () => {
  it.each(["ctx.fillStyle = '#ffcc00';", 'const glow = `rgba(255, 200, 0, ${alpha})`;', "const tone = '255, 200, 0';", 'const c = "oklch(0.5 0.1 20)";'])(
    'rejects a colour literal: %s',
    (source) => {
      expect(checkScript('scene.ts', source).map((violation) => violation.rule)).toEqual(['script-color-literal']);
    },
  );

  it.each(["document.querySelector('#content');", "const tone = token('--tone-core');", 'const [r, g, b] = triplet;'])(
    'accepts code without colour literals: %s',
    (source) => {
      expect(checkScript('scene.ts', source)).toEqual([]);
    },
  );
});

describe('design system gate: Astro files', () => {
  it('checks style blocks, style attributes, scripts and paint attributes', () => {
    const source = [
      '---',
      "const shade = '#123456';",
      '---',
      '<p style="margin: 4px">x</p>',
      '<svg><path fill="#fff" stroke="currentColor" /></svg>',
      '<style>.a { color: red; }</style>',
      "<script>el.style.color = 'rgb(1, 2, 3)';</script>",
    ].join('\n');
    expect(checkAstro('x.astro', source).map((violation) => violation.rule).sort()).toEqual([
      'color-literal',
      'color-literal',
      'script-color-literal',
      'script-color-literal',
      'spacing-token',
    ]);
  });

  it('accepts Tokens and paint keywords', () => {
    const source = '<svg><path fill="var(--mk-core)" stroke="none" /><use fill="url(#glow)" /></svg>\n<style>.a { color: var(--ink); }</style>';
    expect(checkAstro('x.astro', source)).toEqual([]);
  });
});

describe('design system gate: theme parity', () => {
  const light = ':root { --bg: oklch(1 0 0); }';
  const system = "@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { --bg: oklch(0 0 0); --ink: oklch(1 0 0); } }";

  it('accepts identical dark blocks', () => {
    const chosen = ":root[data-theme='dark'] { --ink: oklch(1 0 0); --bg: oklch(0 0 0); }";
    expect(checkThemeParity('theme.css', [light, system, chosen].join('\n'))).toEqual([]);
  });

  it('reports a Token that differs between the dark blocks', () => {
    const chosen = ":root[data-theme='dark'] { --bg: oklch(0 0 0); }";
    expect(checkThemeParity('theme.css', [light, system, chosen].join('\n')).map((violation) => violation.declaration)).toEqual([
      '--ink: oklch(1 0 0)',
    ]);
  });

  it('reports a missing dark block', () => {
    expect(checkThemeParity('theme.css', light)).toHaveLength(1);
  });
});

describe('design system gate: the repository', () => {
  const violations = scan(ROOT);

  it('has no raw visual value outside the Token file', () => {
    const offenders = [...violations]
      .filter(([file]) => !legacy.includes(file))
      .flatMap(([, found]) => found.map((v) => `${v.file}: ${v.rule}: ${v.declaration} <- ${v.where}`));
    expect(offenders).toEqual([]);
  });

  it('keeps the legacy list shrinking: every listed file still exists and still has violations', () => {
    const stale = legacy.filter((file) => !existsSync(path.join(ROOT, file)) || !violations.has(file));
    expect(stale).toEqual([]);
  });
});
