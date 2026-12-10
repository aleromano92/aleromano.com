export interface Violation {
  file: string;
  rule: string;
  where: string;
  declaration: string;
}

type DeclarationCheck = (property: string, value: string, bare: string) => boolean;

export const BREAKPOINTS = ['58rem', '40rem', '24rem', '21.5rem'];

const NAMED_COLOR =
  /\b(black|white|red|green|blue|yellow|purple|violet|gray|grey|orange|pink|gold|silver|brown|cyan|magenta|navy|teal|maroon|olive|lime|aqua|fuchsia|indigo|crimson|ivory|beige|khaki|salmon|coral|tan)\b/i;
const COLOR_FUNCTION = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/i;
const COLOR_PROPERTY = /color|background|border|outline|fill|stroke|shadow|mask|filter|decoration|caret|accent/;
const SPACING_PROPERTY =
  /^(?:margin|padding|inset|scroll-margin|scroll-padding)(?:-[a-z]+)*$|^(?:gap|row-gap|column-gap|top|right|bottom|left)$/;
const BORDER_PROPERTY = /^(?:border|outline)(?:-[a-z]+)*$/;
const MOTION_PROPERTY = /^(?:transition|animation)(?:-[a-z]+)*$/;
const RADIUS_PROPERTY = /^border(?:-[a-z]+)*-radius$/;
const LENGTH_LITERAL = /(?<![\w.-])-?\d*\.?\d+(?:rem|px|vw|vh|vmin|vmax|ch|pt)\b/g;
const TIME_LITERAL = /(?<![\w.-])\d*\.?\d+m?s\b/;
const EASING_LITERAL = /cubic-bezier\(|\bease(?:-in|-out|-in-out)?\b/;
const ZERO_LENGTH = /^-?0(?:px|rem)?$/;
const TOKEN_REFERENCE = /var\(--[\w-]+(?:,[^()]*)?\)/g;

function withoutTokens(value: string): string {
  let current = value;
  let previous = '';
  while (current !== previous) {
    previous = current;
    current = current.replace(TOKEN_REFERENCE, 'VAR');
  }
  return current;
}

function lengths(bare: string): string[] {
  return bare.match(LENGTH_LITERAL) ?? [];
}

function onlyTokens(value: string): boolean {
  return /^VAR(?:\s*[,/]?\s*VAR)*$/.test(withoutTokens(value).trim());
}

function isToken(value: string, prefix: string, keywords: string[]): boolean {
  return keywords.includes(value) || new RegExp(`^var\\(--${prefix}-[\\w-]+\\)$`).test(value);
}

const DECLARATION_CHECKS: Record<string, DeclarationCheck> = {
  'color-literal': (property, _value, bare) =>
    COLOR_FUNCTION.test(bare) || (COLOR_PROPERTY.test(property) && NAMED_COLOR.test(bare)),
  'font-token': (property, value) => property === 'font' && !isToken(value, 'text', ['inherit']),
  'font-size-token': (property, value) => property === 'font-size' && !isToken(value, 'fs', ['inherit']),
  'font-family-token': (property, value) => property === 'font-family' && !isToken(value, 'font', ['inherit']),
  'tracking-token': (property, value) =>
    property === 'letter-spacing' && !isToken(value, 'track', ['0', 'normal', 'inherit']),
  'spacing-token': (property, _value, bare) =>
    SPACING_PROPERTY.test(property) && lengths(bare).some((length) => !ZERO_LENGTH.test(length)),
  'radius-token': (property, _value, bare) =>
    RADIUS_PROPERTY.test(property) && /\d/.test(bare.replace(/\b50%|\b0\b/g, '')),
  'border-width-token': (property, _value, bare) =>
    BORDER_PROPERTY.test(property) &&
    !property.includes('radius') &&
    lengths(bare).some((length) => !ZERO_LENGTH.test(length)),
  'motion-token': (property, _value, bare) =>
    MOTION_PROPERTY.test(property) && (TIME_LITERAL.test(bare) || EASING_LITERAL.test(bare)),
  'layer-token': (property, value) =>
    property === 'z-index' && /^-?\d+$/.test(value) && Math.abs(Number(value)) > 3,
  'shadow-token': (property, value) =>
    /^(?:box|text)-shadow$/.test(property) && !['none', 'inherit'].includes(value) && !onlyTokens(value),
  'custom-property-literal': (property, _value, bare) =>
    property.startsWith('--') && (lengths(bare).length > 0 || TIME_LITERAL.test(bare)),
};

function normalise(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*!important$/, '');
}

export function checkDeclarations(file: string, where: string, body: string): Violation[] {
  const found: Violation[] = [];
  for (const match of body.matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;]+)/g)) {
    const property = match[1];
    const value = normalise(match[2]);
    const bare = withoutTokens(value);
    for (const [rule, isViolation] of Object.entries(DECLARATION_CHECKS)) {
      if (isViolation(property, value, bare)) {
        found.push({ file, rule, where: where.slice(0, 60), declaration: `${property}: ${value.slice(0, 90)}` });
      }
    }
  }
  return found;
}

function checkBreakpoints(file: string, head: string): Violation[] {
  if (!head.startsWith('@media')) return [];
  const widths = [...head.matchAll(/(?:min|max)-width:\s*([^)]+)\)/g)].map((match) => match[1].trim());
  return widths
    .filter((width) => !BREAKPOINTS.includes(width))
    .map((width) => ({ file, rule: 'breakpoint', where: head, declaration: width }));
}

export function checkCss(file: string, css: string): Violation[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const found: Violation[] = [];
  const open: string[] = [];
  let position = 0;
  for (const brace of text.matchAll(/[{}]/g)) {
    const index = brace.index ?? 0;
    const chunk = text.slice(position, index);
    if (brace[0] === '{') {
      const head = (chunk.split(';').pop() ?? '').trim().replace(/\s+/g, ' ');
      open.push(head);
      found.push(...checkBreakpoints(file, head));
    } else {
      const selector = open.pop() ?? '';
      if (!selector.startsWith('@')) found.push(...checkDeclarations(file, selector, chunk));
    }
    position = index + 1;
  }
  return found;
}

const SCRIPT_COLOR =
  /(['"`])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\1|rgba?\(\s*\d|hsla?\(\s*\d|oklch\(\s*\d|['"`]\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*['"`]/gi;

export function checkScript(file: string, source: string): Violation[] {
  return (source.match(SCRIPT_COLOR) ?? []).map((hit) => ({
    file,
    rule: 'script-color-literal',
    where: 'script',
    declaration: hit,
  }));
}

function tokenBlock(css: string, opener: string): string[] | null {
  const start = css.indexOf(opener);
  if (start === -1) return null;
  const end = css.indexOf('}', start);
  return css
    .slice(start + opener.length, end)
    .split(';')
    .map((declaration) => declaration.trim().replace(/\s+/g, ' '))
    .filter((declaration) => declaration.startsWith('--'))
    .sort();
}

export function checkThemeParity(file: string, css: string): Violation[] {
  const system = tokenBlock(css, ":root:not([data-theme='light']) {");
  const chosen = tokenBlock(css, ":root[data-theme='dark'] {");
  if (!system || !chosen) {
    return [{ file, rule: 'theme-parity', where: 'dark token blocks', declaration: 'a dark token block is missing' }];
  }
  const missingFrom = (source: string[], other: string[]) => source.filter((declaration) => !other.includes(declaration));
  return [...missingFrom(system, chosen), ...missingFrom(chosen, system)].map((declaration) => ({
    file,
    rule: 'theme-parity',
    where: 'dark token blocks differ',
    declaration,
  }));
}

const PAINT_ATTRIBUTE = /\b(fill|stroke|stop-color|flood-color|lighting-color|color|bgcolor)="([^"{}]*)"/g;
const PAINT_KEYWORDS = /^(?:none|currentColor|inherit|transparent|context-fill|context-stroke|url\(#[\w-]+\)|var\(--[\w-]+\))$/;

function checkPaintAttributes(file: string, markup: string): Violation[] {
  return [...markup.matchAll(PAINT_ATTRIBUTE)]
    .filter((match) => !PAINT_KEYWORDS.test(match[2].trim()))
    .map((match) => ({ file, rule: 'color-literal', where: 'attribute', declaration: `${match[1]}="${match[2]}"` }));
}

function blocks(source: string, tag: string): string[] {
  const pattern = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g');
  return [...source.matchAll(pattern)].map((match) => match[1]);
}

function styleAttributes(markup: string): string[] {
  const quoted = [...markup.matchAll(/\bstyle="([^"]*)"/g)].map((match) => match[1]);
  const templated = [...markup.matchAll(/\bstyle=\{`([^`]*)`\}/g)].map((match) => match[1]);
  return [...quoted, ...templated];
}

export function checkAstro(file: string, source: string): Violation[] {
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(source)?.[1] ?? '';
  const markup = source
    .replace(/^---\n[\s\S]*?\n---/, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  return [
    ...blocks(source, 'style').flatMap((css) => checkCss(file, css)),
    ...[frontmatter, ...blocks(source, 'script')].flatMap((script) => checkScript(file, script)),
    ...styleAttributes(markup).flatMap((style) => checkDeclarations(file, 'style attribute', style)),
    ...checkPaintAttributes(file, markup),
  ];
}

const CODE_FENCE = /^(`{3,})[^\n]*\n[\s\S]*?\n\1[ \t]*$/gm;

export function checkDeck(file: string, source: string): Violation[] {
  return checkAstro(file, source.replace(CODE_FENCE, ''));
}
