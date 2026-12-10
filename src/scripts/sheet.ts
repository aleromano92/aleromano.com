import { marked } from 'marked';
import { motion } from './motion';

marked.use({
  renderer: {
    html() {
      return '';
    },
  },
});

export interface SheetRequest {
  title: string;
  stream: ReadableStream<string>;
  opener?: HTMLElement;
}

interface SheetParts {
  dialog: HTMLDialogElement;
  title: HTMLElement;
  body: HTMLElement;
}

let reader: ReadableStreamDefaultReader<string> | null = null;
let opener: HTMLElement | null = null;

export function renderAnswer(markdown: string): string {
  return (marked.parse(markdown) as string).replace(/>\s*\n\s*</g, '><').trim();
}

function sheetParts(): SheetParts | null {
  const dialog = document.querySelector<HTMLDialogElement>('[data-sheet]');
  const title = dialog?.querySelector<HTMLElement>('[data-sheet-title]');
  const body = dialog?.querySelector<HTMLElement>('[data-sheet-body]');
  return dialog && title && body ? { dialog, title, body } : null;
}

function show(parts: SheetParts, title: string): void {
  parts.title.textContent = title;
  parts.body.textContent = '';
  parts.body.setAttribute('aria-busy', 'true');
  if (!parts.dialog.open) parts.dialog.showModal();
}

function settle(parts: SheetParts, html: string): void {
  parts.body.removeAttribute('aria-busy');
  parts.body.innerHTML = html;
}

export function showSheetError(title: string, from?: HTMLElement): void {
  const parts = sheetParts();
  if (!parts) return;
  opener = from ?? opener;
  show(parts, title);
  parts.body.removeAttribute('aria-busy');
  parts.body.textContent = parts.dialog.dataset.error ?? '';
}

export async function streamIntoSheet(request: SheetRequest): Promise<boolean> {
  const parts = sheetParts();
  if (!parts) return false;
  opener = request.opener ?? null;
  show(parts, request.title);
  const live = motion().allowed();
  const current = request.stream.getReader();
  reader = current;
  let answer = '';
  try {
    for (;;) {
      const { done, value } = await current.read();
      if (done || reader !== current) break;
      answer += value;
      if (live) settle(parts, renderAnswer(answer));
    }
    if (reader === current) settle(parts, renderAnswer(answer));
  } catch {
    if (reader === current) showSheetError(request.title);
    return false;
  } finally {
    current.releaseLock();
    if (reader === current) reader = null;
  }
  return answer !== '';
}

export function initSheet(): void {
  const parts = sheetParts();
  if (!parts) return;
  parts.dialog.addEventListener('close', () => {
    const active = reader;
    reader = null;
    active?.cancel().catch(() => undefined);
    opener?.focus();
    opener = null;
  });
}
