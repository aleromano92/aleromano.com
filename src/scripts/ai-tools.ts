import { detectFeatures, summarize, translate, type BuiltInAIFeatures, type SummaryType } from '../utils/built-in-ai';
import { trackEvent } from './analytics';
import { showSheetError, streamIntoSheet } from './sheet';

type Progress = (loaded: number, total: number) => void;

interface Tools {
  container: HTMLElement;
  status: HTMLElement | null;
  note: HTMLElement | null;
  postLanguage: string;
}

export function downloadMessage(message: string, loaded: number, total: number): string {
  return total > 0 ? `${message} ${Math.round((loaded / total) * 100)}%` : message;
}

export function enabledFeatures(features: BuiltInAIFeatures): string {
  return [features.summarize ? 'summarize' : null, features.translate ? `translate:${features.targetLang}` : null]
    .filter(Boolean)
    .join(',');
}

export function postText(prose: Element | null): string {
  if (!prose) return '';
  return [...prose.children]
    .filter((block) => !block.classList.contains('art-end'))
    .map((block) => block.textContent?.trim() ?? '')
    .filter(Boolean)
    .join('\n\n');
}

function track(elementId: string, elementText: string): void {
  trackEvent({ type: 'ai_feature', path: window.location.pathname, elementId, elementText });
}

function button(tools: Tools, action: string): HTMLButtonElement | null {
  return tools.container.querySelector<HTMLButtonElement>(`[data-ai="${action}"]`);
}

function progressReporter(tools: Tools): Progress {
  return (loaded, total) => {
    if (!tools.status) return;
    tools.status.textContent = downloadMessage(tools.container.dataset.downloading ?? '', loaded, total);
    tools.status.hidden = false;
  };
}

async function run(
  tools: Tools,
  trigger: HTMLButtonElement,
  feature: string,
  start: (text: string, onProgress: Progress) => Promise<ReadableStream<string>>,
): Promise<void> {
  const title = trigger.dataset.sheetTitle ?? '';
  trigger.disabled = true;
  track('ai-feature-clicked', feature);
  try {
    const stream = await start(postText(document.querySelector('[data-prose]')), progressReporter(tools));
    if (tools.status) tools.status.hidden = true;
    if (await streamIntoSheet({ title, stream, opener: trigger })) track('ai-feature-completed', feature);
  } catch (error) {
    console.error('Built-in AI request failed:', error);
    showSheetError(title, trigger);
  } finally {
    trigger.disabled = false;
    if (tools.status) tools.status.hidden = true;
  }
}

function enableSummaries(tools: Tools): void {
  for (const type of ['tldr', 'key-points'] as SummaryType[]) {
    const trigger = button(tools, type);
    if (!trigger) continue;
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      void run(tools, trigger, type, (text, onProgress) => summarize(text, type, tools.postLanguage, onProgress));
    });
  }
}

function enableTranslation(tools: Tools, targetLanguage: string, targetName: string): void {
  const trigger = button(tools, 'translate');
  const label = trigger?.querySelector<HTMLElement>('[data-ai-label]');
  if (!trigger || !label) return;
  label.textContent = (label.dataset.template ?? '').replace('{language}', targetName);
  trigger.hidden = false;
  trigger.addEventListener('click', () => {
    void run(tools, trigger, `translate:${targetLanguage}`, (text, onProgress) =>
      translate(text, tools.postLanguage, targetLanguage, onProgress),
    );
  });
}

export async function initAiTools(): Promise<void> {
  const container = document.querySelector<HTMLElement>('[data-ai-tools]');
  if (!container) return;
  const tools: Tools = {
    container,
    status: document.querySelector<HTMLElement>('[data-ai-status]'),
    note: document.querySelector<HTMLElement>('[data-ai-note]'),
    postLanguage: container.dataset.postLanguage ?? 'en',
  };
  const features = await detectFeatures(tools.postLanguage);
  if (!features.summarize && !features.translate) return;
  track('ai-features-detected', enabledFeatures(features));
  container.hidden = false;
  if (tools.note) tools.note.hidden = false;
  if (features.summarize) enableSummaries(tools);
  if (features.translate && features.targetLang) {
    enableTranslation(tools, features.targetLang, features.targetLangName ?? features.targetLang);
  }
}
