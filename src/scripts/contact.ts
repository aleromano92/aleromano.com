import {
  buildSubmissionPayload,
  fetchContactToken,
  getReasonView,
  parseReasonPreselection,
  submitWithTokenRecovery,
  type SubmitMessages,
  type SubmitOutcome,
} from './contact-form';

export interface ContactTexts {
  submit: string;
  submitting: string;
  messages: SubmitMessages;
}

const EMAIL_ERROR_CODES = ['email-syntax', 'email-domain'];
const NO_REASON = 'none';

function part<T extends Element>(form: Element, selector: string): T {
  return form.querySelector(selector) as T;
}

export function pickedReason(form: Element): string {
  return form.querySelector('input[name="reason"]:checked')?.getAttribute('value') ?? '';
}

export function say(form: Element, kind: 'success' | 'error' | '', text: string): void {
  const status = part<HTMLElement>(form, '[data-status]');
  status.toggleAttribute('hidden', text === '');
  status.setAttribute('data-kind', kind);
  status.textContent = text;
}

export function flagEmail(form: Element, text: string): void {
  const note = part<HTMLElement>(form, '[data-field-error]');
  note.toggleAttribute('hidden', text === '');
  note.textContent = text;
  part<HTMLElement>(form, '[name="email"]').toggleAttribute('aria-invalid', false);
  if (text !== '') part<HTMLElement>(form, '[name="email"]').setAttribute('aria-invalid', 'true');
}

export function showReason(form: Element, reason: string): void {
  const view = getReasonView(reason);
  for (const helper of form.querySelectorAll('[data-helper]')) {
    helper.toggleAttribute('hidden', helper.getAttribute('data-helper') !== (reason || NO_REASON));
  }
  part<HTMLElement>(form, '[data-fields]').toggleAttribute('disabled', !view.enableForm);
  part<HTMLElement>(form, '[data-fields]').toggleAttribute('hidden', !view.showForm);
  part<HTMLElement>(form, '[data-post-title]').toggleAttribute('hidden', !view.showBlogPostTitle);
  flagEmail(form, '');
  say(form, '', '');
}

export function isEmailProblem(outcome: SubmitOutcome): boolean {
  return !outcome.success && EMAIL_ERROR_CODES.includes(outcome.code ?? '');
}

function report(form: HTMLFormElement, outcome: SubmitOutcome): void {
  if (outcome.success) {
    form.reset();
    showReason(form, '');
    say(form, 'success', outcome.message);
    part<HTMLElement>(form, '[data-status]').focus();
    return;
  }
  if (isEmailProblem(outcome)) {
    flagEmail(form, outcome.message);
    part<HTMLElement>(form, '[name="email"]').focus();
    return;
  }
  say(form, 'error', outcome.message);
  part<HTMLElement>(form, '[data-submit]').focus();
}

function preselect(form: HTMLFormElement): void {
  const preselection = parseReasonPreselection(window.location.search);
  if (!preselection) return;
  const choice = form.querySelector<HTMLInputElement>(`input[name="reason"][value="${preselection.reason}"]`);
  if (choice) choice.checked = true;
  if (preselection.blogPostTitle) {
    part<HTMLInputElement>(form, '[name="blogPostTitle"]').value = preselection.blogPostTitle;
  }
}

export function initContactForm(): void {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const texts: ContactTexts = JSON.parse(form.dataset.texts ?? '{}');
  const submit = part<HTMLButtonElement>(form, '[data-submit]');
  let token: Promise<string | null> | null = null;
  const ensureToken = (): Promise<string | null> => {
    token ??= fetchContactToken();
    return token;
  };
  const setSubmitting = (submitting: boolean): void => {
    submit.disabled = submitting;
    submit.textContent = submitting ? texts.submitting : texts.submit;
  };

  form.addEventListener('focusin', ensureToken, { once: true });
  form.addEventListener('change', (event) => {
    if ((event.target as HTMLInputElement).name !== 'reason') return;
    void ensureToken();
    showReason(form, pickedReason(form));
  });
  form.addEventListener('input', (event) => {
    if ((event.target as Element).hasAttribute('aria-invalid')) flagEmail(form, '');
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    say(form, '', '');
    const payload = buildSubmissionPayload(Object.fromEntries(new FormData(form)));
    setSubmitting(true);
    const outcome = await submitWithTokenRecovery(payload, await ensureToken(), texts.messages);
    if (outcome.code === 'invalid-token') token = null;
    setSubmitting(false);
    report(form, outcome);
  });

  preselect(form);
  showReason(form, pickedReason(form));
}
