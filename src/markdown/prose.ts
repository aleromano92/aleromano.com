export interface ProseNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: ProseNode[];
}

export interface ProseFile {
  path?: string;
}

const SITE_HOSTS = new Set(['aleromano.com', 'www.aleromano.com']);
const ITALIAN_CONTENT = /[\\/]it[\\/]/;
const PLAIN_LANGUAGES = new Set(['plaintext', 'text', 'txt', 'plain']);
const CODE_LABELS = { en: 'Code sample', it: 'Esempio di codice' };

type ProseLanguage = keyof typeof CODE_LABELS;

export function isExternalLink(href: unknown): boolean {
  if (typeof href !== 'string' || !/^https?:\/\//i.test(href)) return false;
  try {
    return !SITE_HOSTS.has(new URL(href).hostname);
  } catch {
    return false;
  }
}

function classNames(node: ProseNode): string[] {
  const value = node.properties?.className ?? node.properties?.class;
  if (Array.isArray(value)) return value.map(String);
  return typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : [];
}

function holdsImage(node: ProseNode): boolean {
  return (node.children ?? []).some((child) => child.tagName === 'img' || holdsImage(child));
}

function markExternalLink(node: ProseNode): void {
  const properties = (node.properties ??= {});
  if (!isExternalLink(properties.href)) return;
  properties.target = '_blank';
  properties.rel = ['noopener', 'noreferrer'];
  if (holdsImage(node)) return;
  const names = classNames(node);
  delete properties.class;
  properties.className = [...new Set([...names, 'ext'])];
}

function labelCodeBlock(node: ProseNode, language: ProseLanguage): void {
  const properties = (node.properties ??= {});
  const code = properties.dataLanguage ?? properties['data-language'];
  const named = typeof code === 'string' && code !== '' && !PLAIN_LANGUAGES.has(code);
  properties.tabIndex = 0;
  properties.role = 'region';
  properties.ariaLabel = named ? `${CODE_LABELS[language]} (${code})` : CODE_LABELS[language];
}

function makeTableScrollable(node: ProseNode): void {
  (node.properties ??= {}).tabIndex = 0;
}

const DECORATORS: Record<string, (node: ProseNode, language: ProseLanguage) => void> = {
  a: markExternalLink,
  pre: labelCodeBlock,
  table: makeTableScrollable,
};

function decorate(node: ProseNode, language: ProseLanguage): void {
  if (node.type === 'element' && node.tagName) DECORATORS[node.tagName]?.(node, language);
  for (const child of node.children ?? []) decorate(child, language);
}

export function proseLanguage(file: ProseFile | undefined): ProseLanguage {
  return ITALIAN_CONTENT.test(file?.path ?? '') ? 'it' : 'en';
}

export function rehypeProse() {
  return (tree: ProseNode, file?: ProseFile): void => decorate(tree, proseLanguage(file));
}
