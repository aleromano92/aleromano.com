const fs = require('fs');

const BREAKPOINTS = ['58rem', '40rem', '24rem', '21.5rem'];
const NAMED = /\b(black|white|red|green|blue|yellow|purple|violet|gray|grey|orange|pink|gold|silver|brown|cyan|magenta|navy|teal|maroon|olive|lime|aqua|fuchsia|indigo|crimson|ivory|beige|khaki|salmon|coral|tan)\b/i;
const COLOR_FN = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/i;
const SPACING = /^(?:margin|padding|inset|scroll-margin|scroll-padding)(?:-[a-z]+)*$|^(?:gap|row-gap|column-gap|top|right|bottom|left)$/;
const BORDER = /^(?:border|outline)(?:-[a-z]+)*$/;
const MOTION = /^(?:transition|animation)(?:-[a-z]+)*$/;
const COLOR_PROPS = /color|background|border|outline|fill|stroke|shadow|mask|filter|decoration|caret|accent/;

function stripVars(value) {
  let out = value;
  let previous;
  do {
    previous = out;
    out = out.replace(/var\(--[\w-]+(?:,[^()]*)?\)/g, 'VAR');
  } while (out !== previous);
  return out;
}

function onlyVars(value) {
  return /^(?:VAR)(?:\s*[,/]?\s*VAR)*$/.test(stripVars(value).trim());
}

const lengthLiteral = /(?<![\w.-])-?\d*\.?\d+(?:rem|px|vw|vh|vmin|vmax|ch|pt)\b/g;

const RULES = [
  ['color-literal', (prop, value, bare) => COLOR_FN.test(bare) || (COLOR_PROPS.test(prop) && NAMED.test(bare))],
  ['font-token', (prop, value) => prop === 'font' && !/^(?:inherit|var\(--text-[\w-]+\))$/.test(value)],
  ['font-size-token', (prop, value) => prop === 'font-size' && !/^(?:inherit|var\(--fs-[\w-]+\))$/.test(value)],
  ['font-family-token', (prop, value) => prop === 'font-family' && !/^(?:inherit|var\(--font-[\w-]+\))$/.test(value)],
  ['tracking-token', (prop, value) => prop === 'letter-spacing' && !/^(?:0|normal|inherit|var\(--track-[\w-]+\))$/.test(value)],
  ['spacing-token', (prop, value, bare) => SPACING.test(prop) && (bare.match(lengthLiteral) || []).some((t) => !/^-?0(?:px|rem)?$/.test(t))],
  ['radius-token', (prop, value, bare) => /^border(?:-[a-z]+)*-radius$/.test(prop) && /\d/.test(bare.replace(/\b50%|\b0\b/g, ''))],
  ['border-width-token', (prop, value, bare) => BORDER.test(prop) && !/radius/.test(prop) && (bare.match(lengthLiteral) || []).some((t) => !/^0(?:px)?$/.test(t))],
  ['motion-token', (prop, value, bare) => MOTION.test(prop) && (/(?<![\w.-])\d*\.?\d+m?s\b/.test(bare) || /cubic-bezier\(|\bease(?:-in|-out|-in-out)?\b/.test(bare))],
  ['layer-token', (prop, value) => prop === 'z-index' && /^-?\d+$/.test(value) && Math.abs(Number(value)) > 3],
  ['shadow-token', (prop, value) => /^(?:box|text)-shadow$/.test(prop) && !/^(?:none|inherit)$/.test(value) && !onlyVars(value)],
  ['custom-property-literal', (prop, value, bare) => prop.startsWith('--') && (lengthLiteral.test(bare) || /(?<![\w.-])\d*\.?\d+m?s\b/.test(bare))],
];

function check(file, css) {
  const found = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = [];
  let pos = 0;
  const brace = /[{}]/g;
  let m;
  while ((m = brace.exec(text))) {
    if (m[0] === '{') {
      const head = text.slice(pos, m.index).split(';').pop().trim().replace(/\s+/g, ' ');
      stack.push(head);
      if (/^@media/.test(head)) {
        for (const w of head.match(/(?:min|max)-width:\s*([^)]+)\)/g) || []) {
          const v = w.split(':')[1].replace(')', '').trim();
          if (!BREAKPOINTS.includes(v)) found.push({ file, rule: 'breakpoint', where: head, decl: v });
        }
      }
    } else {
      const body = text.slice(pos, m.index);
      const sel = stack.pop() || '';
      if (!sel.startsWith('@')) {
        for (const d of body.matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;]+)/g)) {
          const prop = d[1];
          const value = d[2].trim().replace(/\s+/g, ' ').replace(/\s*!important$/, '');
          const bare = stripVars(value);
          for (const [id, bad] of RULES) {
            lengthLiteral.lastIndex = 0;
            if (bad(prop, value, bare)) found.push({ file, rule: id, where: sel.slice(0, 60), decl: prop + ': ' + value.slice(0, 90) });
          }
        }
      }
    }
    pos = m.index + 1;
  }
  return found;
}

const SCRIPT_COLOR = /#[0-9a-f]{3,8}\b(?=['"`])|rgba?\(\s*\d|['"`]\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*['"`]|hsla?\(\s*\d|oklch\(\s*\d/gi;

function checkScript(file, js) {
  return (js.match(SCRIPT_COLOR) || []).map((hit) => ({ file, rule: 'script-color-literal', where: '', decl: hit }));
}

function tokenBlock(css, opener) {
  const start = css.indexOf(opener);
  if (start === -1) return null;
  const end = css.indexOf('}', start);
  return css
    .slice(start + opener.length, end)
    .split(';')
    .map((d) => d.trim().replace(/\s+/g, ' '))
    .filter((d) => d.startsWith('--'))
    .sort();
}

function checkTheme(file, css) {
  const system = tokenBlock(css, ":root:not([data-theme='light']) {");
  const chosen = tokenBlock(css, ":root[data-theme='dark'] {");
  if (!system || !chosen) return [{ file, rule: 'theme-parity', where: '', decl: 'a dark token block is missing' }];
  const only = (a, b) => a.filter((d) => !b.includes(d));
  return [...only(system, chosen), ...only(chosen, system)].map((decl) => ({ file, rule: 'theme-parity', where: 'dark token blocks differ', decl }));
}

module.exports = { check, checkScript, checkTheme, BREAKPOINTS };

if (require.main === module) {
  const all = [];
  for (const file of process.argv.slice(2)) {
    const src = fs.readFileSync(file, 'utf8');
    if (/theme\.css$/.test(file)) all.push(...checkTheme(file, src));
    else all.push(...(/\.c?js$/.test(file) ? checkScript(file, src) : check(file, src)));
  }
  const byRule = {};
  all.forEach((f) => (byRule[f.rule] = (byRule[f.rule] || 0) + 1));
  all.slice(0, Number(process.env.MAX || 400)).forEach((f) => console.log(`${f.rule.padEnd(24)} ${f.decl.padEnd(60)} <- ${f.where}`));
  console.log(JSON.stringify(byRule), 'total', all.length);
  process.exit(all.length ? 1 : 0);
}
