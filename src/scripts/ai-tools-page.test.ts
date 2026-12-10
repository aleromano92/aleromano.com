import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, settled, type TestPage } from '../mocks/page';
import type { BuiltInAIFeatures } from '../utils/built-in-ai';

vi.mock('../utils/built-in-ai', () => ({ detectFeatures: vi.fn(), summarize: vi.fn(), translate: vi.fn() }));

const BODY = `
  <div data-prose><p>First paragraph.</p><p> Second one. </p><p> </p><div class="art-end">Share this post</div></div>
  <div data-ai-tools data-post-language="en" data-downloading="Downloading the model…" hidden>
    <button data-ai="tldr" data-sheet-title="TL;DR" hidden>TL;DR</button>
    <button data-ai="key-points" data-sheet-title="Key points" hidden>Key points</button>
    <button data-ai="translate" data-sheet-title="Translation" hidden><span data-ai-label data-template="Translate to {language}"></span></button>
  </div>
  <p data-ai-status hidden></p>
  <p data-ai-note hidden>Runs on your device.</p>
  <dialog data-sheet data-error="Something went wrong."><h2 data-sheet-title></h2><div data-sheet-body></div></dialog>`;

const NOTHING: BuiltInAIFeatures = { summarize: false, translate: false, targetLang: null, targetLangName: null };
const POST_TEXT = 'First paragraph.\n\nSecond one.';

function answer(text: string): ReadableStream<string> {
  return new ReadableStream<string>({
    start(controller) {
      controller.enqueue(text);
      controller.close();
    },
  });
}

async function start(features: Partial<BuiltInAIFeatures>, body = BODY) {
  const page = openPage(body);
  const ai = vi.mocked(await import('../utils/built-in-ai'));
  ai.detectFeatures.mockResolvedValue({ ...NOTHING, ...features });
  await (await import('./ai-tools')).initAiTools();
  return { page, ai };
}

const hidden = (page: TestPage, selector: string) => page.one(selector).hasAttribute('hidden');
const sheet = (page: TestPage) => ({
  open: page.one('[data-sheet]').hasAttribute('open'),
  title: page.one('dialog [data-sheet-title]').textContent,
  body: page.one('[data-sheet-body]').innerHTML,
});

beforeEach(() => {
  vi.resetModules();
});

afterEach(closePage);

describe('the AI tools of a post', () => {
  it('stay hidden in a browser without built-in AI', async () => {
    const { page } = await start({});

    expect(hidden(page, '[data-ai-tools]')).toBe(true);
    expect(hidden(page, '[data-ai-note]')).toBe(true);
  });

  it('show the summaries when the browser can summarise', async () => {
    const { page, ai } = await start({ summarize: true });

    expect(ai.detectFeatures).toHaveBeenCalledWith('en');
    expect(hidden(page, '[data-ai-tools]')).toBe(false);
    expect(hidden(page, '[data-ai-note]')).toBe(false);
    expect(hidden(page, '[data-ai="tldr"]')).toBe(false);
    expect(hidden(page, '[data-ai="key-points"]')).toBe(false);
    expect(hidden(page, '[data-ai="translate"]')).toBe(true);
  });

  it('offer a translation into the language of the browser, by name', async () => {
    const { page } = await start({ translate: true, targetLang: 'it', targetLangName: 'Italian' });

    expect(hidden(page, '[data-ai="translate"]')).toBe(false);
    expect(page.one('[data-ai-label]').textContent).toBe('Translate to Italian');
    expect(hidden(page, '[data-ai="tldr"]')).toBe(true);
  });

  it('name the language by its code when the browser gives no name', async () => {
    const { page } = await start({ translate: true, targetLang: 'de' });

    expect(page.one('[data-ai-label]').textContent).toBe('Translate to de');
  });

  it('summarise the text of the post, without its closing block, into the sheet', async () => {
    const { page, ai } = await start({ summarize: true });
    ai.summarize.mockResolvedValue(answer('A short summary.'));

    page.click('[data-ai="key-points"]');
    expect(page.one('[data-ai="key-points"]').hasAttribute('disabled')).toBe(true);

    await vi.waitFor(() => expect(sheet(page).body).toBe('<p>A short summary.</p>'));
    expect(ai.summarize).toHaveBeenCalledWith(POST_TEXT, 'key-points', 'en', expect.any(Function));
    expect(sheet(page)).toMatchObject({ open: true, title: 'Key points' });
    await vi.waitFor(() => expect(page.one('[data-ai="key-points"]').hasAttribute('disabled')).toBe(false));
  });

  it('translate the post from its language into the one offered', async () => {
    const { page, ai } = await start({ translate: true, targetLang: 'it', targetLangName: 'Italian' });
    ai.translate.mockResolvedValue(answer('Primo paragrafo.'));

    page.click('[data-ai="translate"]');

    await vi.waitFor(() => expect(sheet(page).body).toBe('<p>Primo paragrafo.</p>'));
    expect(ai.translate).toHaveBeenCalledWith(POST_TEXT, 'en', 'it', expect.any(Function));
    expect(sheet(page).title).toBe('Translation');
  });

  it('show how much of the model has arrived while it downloads, then hide the message', async () => {
    const { page, ai } = await start({ summarize: true });
    let deliver = (stream: ReadableStream<string>): void => void stream;
    ai.summarize.mockImplementation((_text, _type, _language, onProgress) => {
      onProgress?.(30, 120);
      return new Promise<ReadableStream<string>>((resolve) => {
        deliver = resolve;
      });
    });

    page.click('[data-ai="tldr"]');
    await settled();
    expect(page.one('[data-ai-status]').textContent).toBe('Downloading the model… 25%');
    expect(hidden(page, '[data-ai-status]')).toBe(false);

    deliver(answer('Done.'));
    await vi.waitFor(() => expect(sheet(page).body).toBe('<p>Done.</p>'));
    expect(hidden(page, '[data-ai-status]')).toBe(true);
  });

  it('say in the sheet that something went wrong when the request fails, and unlock the button', async () => {
    const { page, ai } = await start({ summarize: true });
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    ai.summarize.mockRejectedValue(new Error('no model'));

    page.click('[data-ai="tldr"]');

    await vi.waitFor(() => expect(sheet(page).body).toBe('Something went wrong.'));
    expect(sheet(page)).toMatchObject({ open: true, title: 'TL;DR' });
    expect(logged).toHaveBeenCalled();
    await vi.waitFor(() => expect(page.one('[data-ai="tldr"]').hasAttribute('disabled')).toBe(false));
  });

  it('work without the status line and the note', async () => {
    const body = BODY.replace('<p data-ai-status hidden></p>', '').replace('<p data-ai-note hidden>Runs on your device.</p>', '');
    const { page, ai } = await start({ summarize: true }, body);
    ai.summarize.mockImplementation(async (_text, _type, _language, onProgress) => {
      onProgress?.(1, 2);
      return answer('Fine.');
    });

    page.click('[data-ai="tldr"]');

    await vi.waitFor(() => expect(sheet(page).body).toBe('<p>Fine.</p>'));
  });

  it('are optional: a page without them asks the browser nothing', async () => {
    const { ai } = await start({ summarize: true }, '<div data-prose><p>Text</p></div>');

    expect(ai.detectFeatures).not.toHaveBeenCalled();
  });
});
