import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, settled, type PageOptions, type TestPage } from '../mocks/page';

const BODY = `
  <button class="opener">Summarise</button>
  <dialog data-sheet data-error="Something went wrong.">
    <h2 data-sheet-title></h2>
    <div data-sheet-body></div>
  </dialog>`;

type Sheet = typeof import('./sheet');

async function start(options: PageOptions = {}, body = BODY): Promise<{ page: TestPage; sheet: Sheet }> {
  const page = openPage(body, options);
  const sheet = await import('./sheet');
  sheet.initSheet();
  return { page, sheet };
}

function streamOf(...pieces: string[]): ReadableStream<string> {
  return new ReadableStream<string>({
    start(controller) {
      for (const piece of pieces) controller.enqueue(piece);
      controller.close();
    },
  });
}

function heldStream() {
  let controller!: ReadableStreamDefaultController<string>;
  const cancelled = vi.fn();
  const stream = new ReadableStream<string>({
    start(given) {
      controller = given;
    },
    cancel: cancelled,
  });
  return { stream, cancelled, send: (piece: string) => controller.enqueue(piece), end: () => controller.close() };
}

const view = (page: TestPage) => ({
  open: page.one('[data-sheet]').hasAttribute('open'),
  title: page.one('[data-sheet-title]').textContent,
  busy: page.one('[data-sheet-body]').hasAttribute('aria-busy'),
  body: page.one('[data-sheet-body]').innerHTML,
});

beforeEach(() => {
  vi.resetModules();
});

afterEach(closePage);

describe('the sheet', () => {
  it('opens busy under its title, then shows the answer', async () => {
    const { page, sheet } = await start();

    const given = sheet.streamIntoSheet({ title: 'TL;DR', stream: streamOf('**Short**', ' answer.') });
    expect(view(page)).toEqual({ open: true, title: 'TL;DR', busy: true, body: '' });

    expect(await given).toBe(true);
    expect(view(page)).toEqual({ open: true, title: 'TL;DR', busy: false, body: '<p><strong>Short</strong> answer.</p>' });
  });

  it('fills in the answer piece by piece as it arrives', async () => {
    const { page, sheet } = await start();
    const held = heldStream();
    const given = sheet.streamIntoSheet({ title: 'TL;DR', stream: held.stream });

    held.send('One');
    await settled();
    expect(view(page).body).toBe('<p>One</p>');

    held.send(' two');
    held.end();
    await given;
    expect(view(page).body).toBe('<p>One two</p>');
  });

  it('shows the answer in one piece when motion is off', async () => {
    const { page, sheet } = await start({ reducedMotion: true });
    const held = heldStream();
    const given = sheet.streamIntoSheet({ title: 'TL;DR', stream: held.stream });

    held.send('One');
    await settled();
    expect(view(page)).toMatchObject({ busy: true, body: '' });

    held.end();
    await given;
    expect(view(page)).toMatchObject({ busy: false, body: '<p>One</p>' });
  });

  it('reports an empty answer as not given', async () => {
    const { sheet } = await start();

    expect(await sheet.streamIntoSheet({ title: 'TL;DR', stream: streamOf() })).toBe(false);
  });

  it('says that something went wrong when the answer breaks off', async () => {
    const { page, sheet } = await start();
    const broken = new ReadableStream<string>({
      pull(controller) {
        controller.error(new Error('model crashed'));
      },
    });

    expect(await sheet.streamIntoSheet({ title: 'Key points', stream: broken })).toBe(false);
    expect(view(page)).toEqual({ open: true, title: 'Key points', busy: false, body: 'Something went wrong.' });
  });

  it('can show the error by itself', async () => {
    const { page, sheet } = await start();

    sheet.showSheetError('Translate', page.one('.opener'));

    expect(view(page)).toEqual({ open: true, title: 'Translate', busy: false, body: 'Something went wrong.' });
  });

  it('stops reading and gives focus back to its opener when it is closed', async () => {
    const { page, sheet } = await start();
    const held = heldStream();
    const given = sheet.streamIntoSheet({ title: 'TL;DR', stream: held.stream, opener: page.one('.opener') });
    held.send('Part');
    await settled();

    page.one<HTMLDialogElement>('[data-sheet]').close();
    await given;

    expect(held.cancelled).toHaveBeenCalled();
    expect(page.focused()).toBe(page.one('.opener'));
    expect(view(page).body).toBe('<p>Part</p>');
  });

  it('drops an answer that is still arriving when another one is asked for', async () => {
    const { page, sheet } = await start();
    const first = heldStream();
    const earlier = sheet.streamIntoSheet({ title: 'First', stream: first.stream });
    first.send('Old');
    await settled();

    const later = sheet.streamIntoSheet({ title: 'Second', stream: streamOf('New') });
    first.send(' text');
    first.end();
    await Promise.all([earlier, later]);

    expect(view(page)).toMatchObject({ title: 'Second', body: '<p>New</p>' });
  });

  it('is optional: without it nothing is shown and nothing breaks', async () => {
    const { page, sheet } = await start({}, '<button class="opener">Summarise</button>');

    sheet.showSheetError('TL;DR', page.one('.opener'));

    expect(await sheet.streamIntoSheet({ title: 'TL;DR', stream: streamOf('Answer') })).toBe(false);
    expect(page.document.querySelector('[open]')).toBeNull();
  });
});
