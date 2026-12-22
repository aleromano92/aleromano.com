import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { awayPage, inlineScript, retrySeconds, tokensFor } from './page';
import { AWAY_DIR, AWAY_FONT, AWAY_LANGUAGES, awayFiles, readAwaySources } from './sources';
import { awayStrings } from './strings';

const ROOT = process.cwd();
const THEME = `:root {
  --bg: white;
  --ink: black;
  --accent: purple;
  --halo: 0 0 1rem var(--accent);
  --paper: ivory;
  --unused: red;
  --dur-away-retry: 5s;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --bg: black;
    --ink: var(--paper);
    --unused: blue;
  }
}

:root[data-theme='dark'] {
  --bg: navy;
}`;

describe('tokensFor', () => {
  it('keeps the Tokens the page uses, in both Themes, and drops the rest', () => {
    expect(tokensFor(THEME, ['.a { color: var(--ink); background: var(--bg); }'])).toBe(
      ':root{--bg:white;--ink:black;--paper:ivory;}@media (prefers-color-scheme: dark){:root{--bg:black;--ink:var(--paper);}}',
    );
  });

  it('follows a Token that is built from another one', () => {
    expect(tokensFor(THEME, ['.a { box-shadow: var(--halo); }', '<stop style="stop-color: var(--bg)" />'])).toContain('--accent:purple;--halo:0 0 1rem var(--accent);');
  });

  it('leaves a variable the component defines itself to the component', () => {
    expect(tokensFor(THEME, ['.btn { --btn-bg: var(--accent); background: var(--btn-bg); }'])).toContain(':root{--accent:purple;}');
  });

  it('accepts the font faces, which the page may not have', () => {
    expect(() => tokensFor(`:root { --font: var(--face-display, serif); }`, ['.a { font-family: var(--font); }'])).not.toThrow();
  });

  it('refuses a Token theme.css does not define', () => {
    expect(() => tokensFor(THEME, ['.a { color: var(--missing); }'])).toThrow('--missing');
  });

  it('refuses a Theme file without a light block', () => {
    expect(() => tokensFor('', ['.a { color: var(--ink); }'])).toThrow('--ink');
  });
});

describe('retrySeconds', () => {
  it('reads the retry interval from its Token', () => {
    expect(retrySeconds(THEME)).toBe(5);
  });

  it('refuses a Theme file without it', () => {
    expect(() => retrySeconds(':root { --bg: white; }')).toThrow('--dur-away-retry');
  });
});

describe('inlineScript', () => {
  it('turns the exported function into one the page calls', () => {
    expect(inlineScript('export function listen() {\n  start();\n}\n')).toBe('function listen() {\n  start();\n}\nlisten();');
  });

  it('refuses a module that exports no function', () => {
    expect(() => inlineScript('const a = 1;')).toThrow('exports no function');
  });
});

describe('awayPage', () => {
  const sources = { theme: THEME, primitives: '.btn { color: var(--ink); }', styles: '.away { background: var(--bg); }', mark: '<svg class="mark"></svg>', script: 'export function listen() {}' };

  it.each(AWAY_LANGUAGES)('writes the %s page in that language, with the interval the fuse burns for', (language) => {
    const page = awayPage(language, sources);
    const strings = awayStrings(language);

    expect(page).toContain(`<html lang="${language}" data-retry-seconds="5">`);
    expect(page).toContain(`<h1>${strings.title}</h1>`);
    expect(page).toContain(strings.waiting.replace('{s}', '5'));
    expect(page).toContain(`data-waiting="${strings.waiting}"`);
    expect(page).toContain('<meta http-equiv="refresh" content="10">');
  });

  it('carries its styles, the Mark and its script, and asks not to be indexed', () => {
    const page = awayPage('en', sources);

    expect(page).toContain('.btn { color: var(--ink); }\n.away { background: var(--bg); }</style>');
    expect(page).toContain('<svg class="mark"></svg>');
    expect(page).toContain('function listen() {}\nlisten();');
    expect(page).toContain('<meta name="robots" content="noindex">');
  });
});

describe('the away page nginx serves', () => {
  const sources = readAwaySources(ROOT);

  it('is the one `npm run build:away` writes from the current sources', () => {
    const stale = [...awayFiles(ROOT)].filter(([name, content]) => !content.equals(readFileSync(path.join(ROOT, AWAY_DIR, name)))).map(([name]) => `${AWAY_DIR}/${name}`);

    expect(stale).toEqual([]);
  });

  it('has its own copy of the display font, which a font package update leaves alone', () => {
    const font = readFileSync(path.join(ROOT, AWAY_DIR, AWAY_FONT));

    expect(font.subarray(0, 4).toString('latin1')).toBe('wOF2');
  });

  it('runs its script as plain JavaScript, so the source carries no type annotation', () => {
    expect(() => new Function(inlineScript(sources.script))).not.toThrow();
  });

  it('loads nothing the app would have to serve', () => {
    const page = awayPage('en', sources);
    const loaded = [...page.matchAll(/(?:src|href)="([^"#][^"]*)"|url\(['"]?([^'")#][^'")]*)/g)].map((found) => found[1] ?? found[2]);

    expect(loaded).toEqual(['/away/fraunces.woff2']);
  });

  it('defines every Token its styles use', () => {
    const page = awayPage('en', sources);
    const defined = new Set([...page.matchAll(/(--[\w-]+)\s*:/g)].map((found) => found[1]));
    const undefinedTokens = [...new Set([...page.matchAll(/var\((--[\w-]+)(,?)/g)].filter((found) => found[2] === '').map((found) => found[1]))].filter((name) => !defined.has(name));

    expect(undefinedTokens).toEqual([]);
  });
});
