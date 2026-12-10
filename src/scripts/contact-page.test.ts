import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closePage, openPage, settled, type TestPage } from '../mocks/page';
import { initContactForm } from './contact';
import { fetchContactToken, submitWithTokenRecovery, type SubmitOutcome } from './contact-form';

vi.mock('./contact-form', async (original) => ({
  ...(await original<typeof import('./contact-form')>()),
  fetchContactToken: vi.fn(),
  submitWithTokenRecovery: vi.fn(),
}));

const MESSAGES = { success: 'Sent', error: 'Failed', networkError: 'Offline', emailSyntax: 'Bad address', emailDomain: 'Bad domain' };
const TEXTS = JSON.stringify({ submit: 'Send', submitting: 'Sending…', messages: MESSAGES }).replaceAll('"', '&quot;');
const radio = (value: string) => `<input type="radio" name="reason" value="${value}">`;
const BODY = `
  <form data-contact-form data-texts="${TEXTS}">
    ${['consultancy', 'blogpost', 'general', 'problems'].map(radio).join('')}
    <p data-helper="none">Pick a reason first</p>
    <p data-helper="consultancy" hidden>Review my profile</p>
    <fieldset data-fields disabled>
      <div data-post-title hidden><input name="blogPostTitle" value=""></div>
      <input name="email" value="">
      <p data-field-error hidden></p>
      <textarea name="message"></textarea>
      <button data-submit>Send</button>
    </fieldset>
    <p data-status tabindex="-1" hidden></p>
  </form>`;

class FormFields {
  private readonly fields: [string, string][];

  constructor(form: Element) {
    this.fields = [...form.querySelectorAll<HTMLInputElement>('[name]')]
      .filter((field) => field.getAttribute('type') !== 'radio' || field.hasAttribute('checked'))
      .map((field) => [field.getAttribute('name') ?? '', field.value]);
  }

  [Symbol.iterator](): IterableIterator<[string, string]> {
    return this.fields[Symbol.iterator]();
  }
}

function start(address = 'https://aleromano.com/contact'): TestPage {
  const page = openPage(BODY, { address });
  vi.stubGlobal('FormData', FormFields);
  initContactForm();
  return page;
}

function pick(page: TestPage, reason: string): void {
  for (const choice of page.document.querySelectorAll('[name="reason"]')) choice.removeAttribute('checked');
  const choice = page.one(`[name="reason"][value="${reason}"]`);
  choice.setAttribute('checked', '');
  page.fire(choice, 'change');
}

function fill(page: TestPage, email: string, message: string): void {
  page.one<HTMLInputElement>('[name="email"]').value = email;
  page.one<HTMLTextAreaElement>('[name="message"]').value = message;
}

async function send(page: TestPage, outcome: SubmitOutcome): Promise<Event> {
  vi.mocked(submitWithTokenRecovery).mockResolvedValueOnce(outcome);
  const submit = page.fire('form', 'submit');
  await settled();
  return submit;
}

const locked = (page: TestPage) => page.one('[data-fields]').hasAttribute('disabled');
const status = (page: TestPage) => ({
  shown: !page.one('[data-status]').hasAttribute('hidden'),
  kind: page.one('[data-status]').getAttribute('data-kind'),
  text: page.one('[data-status]').textContent,
});

beforeEach(() => {
  vi.mocked(fetchContactToken).mockReset().mockResolvedValue('token-1');
  vi.mocked(submitWithTokenRecovery).mockReset();
});

afterEach(closePage);

describe('the contact form', () => {
  it('keeps its fields locked, and asks for no token, until a reason is picked', () => {
    const page = start();

    expect(locked(page)).toBe(true);
    expect(page.one('[data-helper="none"]').hasAttribute('hidden')).toBe(false);
    expect(fetchContactToken).not.toHaveBeenCalled();
  });

  it('unlocks the fields for the reason picked and fetches its token once', () => {
    const page = start();

    pick(page, 'consultancy');
    expect(locked(page)).toBe(false);
    expect(page.one('[data-helper="consultancy"]').hasAttribute('hidden')).toBe(false);

    pick(page, 'general');
    page.fire('form', 'focusin');
    expect(fetchContactToken).toHaveBeenCalledTimes(1);
  });

  it('fetches the token as soon as the form gets focus', () => {
    const page = start();

    page.fire('[name="reason"]', 'focusin');
    page.fire('[name="reason"]', 'focusin');

    expect(fetchContactToken).toHaveBeenCalledTimes(1);
  });

  it('ignores changes to fields other than the reason', () => {
    const page = start();

    page.fire('[name="email"]', 'change');

    expect(locked(page)).toBe(true);
    expect(fetchContactToken).not.toHaveBeenCalled();
  });

  it('starts with the reason and the post title given in the address', () => {
    const page = start('https://aleromano.com/contact?reason=blogpost&title=My%20post');

    expect(page.one('[name="reason"][value="blogpost"]').hasAttribute('checked')).toBe(true);
    expect(page.one<HTMLInputElement>('[name="blogPostTitle"]').value).toBe('My post');
    expect(page.one('[data-post-title]').hasAttribute('hidden')).toBe(false);
    expect(locked(page)).toBe(false);
  });

  it('starts with a reason alone when the address gives no title', () => {
    const page = start('https://aleromano.com/contact?reason=general');

    expect(page.one('[name="reason"][value="general"]').hasAttribute('checked')).toBe(true);
    expect(page.one<HTMLInputElement>('[name="blogPostTitle"]').value).toBe('');
  });

  it('ignores a reason in the address that it does not offer', () => {
    const page = start('https://aleromano.com/contact?reason=mentoring');

    expect(page.document.querySelector('[name="reason"][checked]')).toBeNull();
  });

  it('sends what was filled in, with the token, and shows that it is sending', async () => {
    const page = start();
    pick(page, 'general');
    fill(page, 'ada@example.com', 'Hello');
    let finish = (outcome: SubmitOutcome): void => void outcome;
    vi.mocked(submitWithTokenRecovery).mockReturnValueOnce(
      new Promise<SubmitOutcome>((resolve) => {
        finish = resolve;
      }),
    );

    const submit = page.fire('form', 'submit');
    await settled();

    expect(submit.defaultPrevented).toBe(true);
    expect(page.one('[data-submit]').hasAttribute('disabled')).toBe(true);
    expect(page.one('[data-submit]').textContent).toBe('Sending…');
    expect(submitWithTokenRecovery).toHaveBeenCalledWith(
      { reason: 'general', email: 'ada@example.com', message: 'Hello' },
      'token-1',
      MESSAGES,
    );

    finish({ success: true, message: 'Sent' });
    await settled();
    expect(page.one('[data-submit]').hasAttribute('disabled')).toBe(false);
    expect(page.one('[data-submit]').textContent).toBe('Send');
  });

  it('confirms a sent message, empties itself and moves focus to the confirmation', async () => {
    const page = start();
    pick(page, 'general');
    fill(page, 'ada@example.com', 'Hello');

    await send(page, { success: true, message: 'Thanks, I will reply soon.' });

    expect(status(page)).toEqual({ shown: true, kind: 'success', text: 'Thanks, I will reply soon.' });
    expect(page.focused()).toBe(page.one('[data-status]'));
    expect(page.one<HTMLInputElement>('[name="email"]').value).toBe('');
    expect(page.document.querySelector('[name="reason"][checked]')).toBeNull();
    expect(locked(page)).toBe(true);
  });

  it('points at the email field when the address is the problem, until the visitor types again', async () => {
    const page = start();
    pick(page, 'general');
    const email = page.one('[name="email"]');

    await send(page, { success: false, code: 'email-domain', message: 'Bad domain' });

    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(page.one('[data-field-error]').textContent).toBe('Bad domain');
    expect(page.one('[data-field-error]').hasAttribute('hidden')).toBe(false);
    expect(page.focused()).toBe(email);
    expect(status(page).shown).toBe(false);

    page.fire('[name="message"]', 'input');
    expect(email.hasAttribute('aria-invalid')).toBe(true);

    page.fire(email, 'input');
    expect(email.hasAttribute('aria-invalid')).toBe(false);
    expect(page.one('[data-field-error]').hasAttribute('hidden')).toBe(true);
  });

  it('reports any other failure next to the button and keeps what was typed', async () => {
    const page = start();
    pick(page, 'general');
    fill(page, 'ada@example.com', 'Hello');

    await send(page, { success: false, message: 'Server down' });

    expect(status(page)).toEqual({ shown: true, kind: 'error', text: 'Server down' });
    expect(page.focused()).toBe(page.one('[data-submit]'));
    expect(page.one<HTMLInputElement>('[name="email"]').value).toBe('ada@example.com');
  });

  it('clears the earlier report when the message is sent again', async () => {
    const page = start();
    pick(page, 'general');
    await send(page, { success: false, message: 'Server down' });
    vi.mocked(submitWithTokenRecovery).mockReturnValueOnce(new Promise<SubmitOutcome>(() => undefined));

    page.fire('form', 'submit');

    expect(status(page).shown).toBe(false);
  });

  it('fetches a new token after one was refused', async () => {
    const page = start();
    pick(page, 'general');
    vi.mocked(fetchContactToken).mockResolvedValueOnce('token-2');

    await send(page, { success: false, code: 'invalid-token', message: 'Try again' });
    await send(page, { success: true, message: 'Sent' });

    expect(fetchContactToken).toHaveBeenCalledTimes(2);
    expect(vi.mocked(submitWithTokenRecovery).mock.calls.map((call) => call[1])).toEqual(['token-1', 'token-2']);
  });

  it('is optional: a page without the form is left alone', () => {
    openPage('<p>No form here</p>');

    initContactForm();

    expect(fetchContactToken).not.toHaveBeenCalled();
  });
});
