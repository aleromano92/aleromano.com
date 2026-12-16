import type { SupportedLanguage } from '../../types/i18n';
import { awayStrings } from './strings.ts';

export interface AwaySources {
  theme: string;
  primitives: string;
  styles: string;
  mark: string;
  script: string;
}

const TOKEN_USE = /var\((--[\w-]+)/g;
const DECLARATION = /(--[\w-]+)\s*:\s*([^;]+);/g;
const LIGHT_BLOCK = /^:root\s*\{([^}]*)\}/m;
const DARK_BLOCK = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme='light'\]\)\s*\{([^}]*)\}/;
const EXPORTED = /^export function (\w+)/m;

function declarations(block: string): Map<string, string> {
  return new Map([...block.matchAll(DECLARATION)].map((found) => [found[1], found[2].trim()]));
}

function used(text: string): string[] {
  return [...text.matchAll(TOKEN_USE)].map((found) => found[1]);
}

function reachable(roots: readonly string[], themes: readonly Map<string, string>[]): Set<string> {
  const seen = new Set<string>();
  const pending = [...roots];
  while (pending.length > 0) {
    const name = pending.pop() as string;
    if (seen.has(name)) continue;
    seen.add(name);
    pending.push(...themes.flatMap((theme) => used(theme.get(name) ?? '')));
  }
  return seen;
}

function rule(selector: string, values: Map<string, string>, wanted: Set<string>): string {
  const lines = [...values].filter(([name]) => wanted.has(name)).map(([name, value]) => `${name}:${value};`);
  return `${selector}{${lines.join('')}}`;
}

export function tokensFor(theme: string, consumers: readonly string[]): string {
  const light = declarations(LIGHT_BLOCK.exec(theme)?.[1] ?? '');
  const dark = declarations(DARK_BLOCK.exec(theme)?.[1] ?? '');
  const wanted = reachable(consumers.flatMap(used), [light, dark]);
  const local = declarations(consumers.join('\n'));
  const missing = [...wanted].filter((name) => !light.has(name) && !local.has(name) && !name.startsWith('--face-'));
  if (missing.length > 0) throw new Error(`the away page uses Tokens theme.css does not define: ${missing.join(', ')}`);
  return `${rule(':root', light, wanted)}@media (prefers-color-scheme: dark){${rule(':root', dark, wanted)}}`;
}

export function retrySeconds(theme: string): number {
  const seconds = /--dur-away-retry:\s*([\d.]+)s;/.exec(theme)?.[1];
  if (seconds === undefined) throw new Error('theme.css does not define --dur-away-retry in seconds');
  return Number(seconds);
}

export function inlineScript(source: string): string {
  const name = EXPORTED.exec(source)?.[1];
  if (name === undefined) throw new Error('the away script exports no function to start');
  return `${source.replace(EXPORTED, 'function $1').trim()}\n${name}();`;
}

function escaped(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

export function awayPage(language: SupportedLanguage, sources: AwaySources): string {
  const strings = awayStrings(language);
  const seconds = retrySeconds(sources.theme);
  const waiting = strings.waiting.replace('{s}', String(seconds));
  return `<!DOCTYPE html>
<html lang="${language}" data-retry-seconds="${seconds}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escaped(strings.pageTitle)} · Alessandro Romano</title>
<noscript><meta http-equiv="refresh" content="${seconds * 2}"></noscript>
<style>${tokensFor(sources.theme, [sources.primitives, sources.styles, sources.mark])}
${sources.primitives.trim()}
${sources.styles.trim()}</style>
</head>
<body>
<main class="away" data-away>
<div class="away-orbit" aria-hidden="true">
${sources.mark.trim()}
<span class="away-track"><span class="away-sway"><span class="away-bob"><span class="away-probe"></span></span></span></span>
</div>
<p class="away-label">${escaped(strings.label)}</p>
<h1>${escaped(strings.title)}</h1>
<p class="away-text">${escaped(strings.text)}</p>
<div class="away-retry">
<p class="away-status" role="status" aria-live="polite" data-away-status data-waiting="${escaped(strings.waiting)}" data-listening="${escaped(strings.listening)}">${escaped(waiting)}</p>
<div class="away-fuse" aria-hidden="true"><i data-away-fuse></i></div>
<button class="btn btn-primary" type="button" data-away-now>${escaped(strings.now)}</button>
</div>
</main>
<script>
${inlineScript(sources.script)}
</script>
</body>
</html>
`;
}
