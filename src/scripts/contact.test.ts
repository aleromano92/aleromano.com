import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { flagEmail, isEmailProblem, pickedReason, say, showReason } from './contact';

function form(checked = '') {
  const radio = (value: string) =>
    `<input type="radio" name="reason" value="${value}"${value === checked ? ' checked' : ''}>`;
  const { document } = parseHTML(`
    <form data-contact-form>
      ${['consultancy', 'blogpost', 'general', 'problems'].map(radio).join('')}
      <p data-helper="none">Pick a reason first</p>
      <p data-helper="consultancy" hidden>Review my profile</p>
      <p data-helper="blogpost" hidden>Share your thoughts</p>
      <div data-helper="problems" hidden>Open an issue</div>
      <fieldset data-fields disabled>
        <div data-post-title hidden><input name="blogPostTitle"></div>
        <input name="email" aria-describedby="e">
        <p id="e" data-field-error hidden></p>
        <button data-submit>Submit</button>
      </fieldset>
      <p data-status hidden></p>
    </form>`);
  return document.querySelector('form') as unknown as Element;
}

const shown = (root: Element, selector: string) => !root.querySelector(selector)?.hasAttribute('hidden');
const visibleHelpers = (root: Element) =>
  [...root.querySelectorAll('[data-helper]')]
    .filter((helper) => !helper.hasAttribute('hidden'))
    .map((helper) => helper.getAttribute('data-helper'));

describe('the reason of a contact message', () => {
  it('is empty until one is picked', () => {
    expect(pickedReason(form())).toBe('');
    expect(pickedReason(form('general'))).toBe('general');
  });

  it('keeps the fields locked and explains why before a reason is picked', () => {
    const root = form();
    showReason(root, '');

    expect(visibleHelpers(root)).toEqual(['none']);
    expect(root.querySelector('[data-fields]')?.hasAttribute('disabled')).toBe(true);
    expect(shown(root, '[data-fields]')).toBe(true);
  });

  it('unlocks the fields and shows the advice for the reason', () => {
    const root = form();
    showReason(root, 'consultancy');

    expect(visibleHelpers(root)).toEqual(['consultancy']);
    expect(root.querySelector('[data-fields]')?.hasAttribute('disabled')).toBe(false);
    expect(shown(root, '[data-post-title]')).toBe(false);
  });

  it('shows no advice for a reason that has none', () => {
    const root = form();
    showReason(root, 'general');

    expect(visibleHelpers(root)).toEqual([]);
    expect(root.querySelector('[data-fields]')?.hasAttribute('disabled')).toBe(false);
  });

  it('asks for the post title only for feedback on a post', () => {
    const root = form();
    showReason(root, 'blogpost');
    expect(shown(root, '[data-post-title]')).toBe(true);

    showReason(root, 'general');
    expect(shown(root, '[data-post-title]')).toBe(false);
  });

  it('replaces the fields with the way to report a problem', () => {
    const root = form();
    showReason(root, 'problems');

    expect(visibleHelpers(root)).toEqual(['problems']);
    expect(shown(root, '[data-fields]')).toBe(false);
    expect(root.querySelector('[data-fields]')?.hasAttribute('disabled')).toBe(true);
  });

  it('clears an earlier error and status when the reason changes', () => {
    const root = form();
    flagEmail(root, 'Wrong address');
    say(root, 'error', 'It failed');
    showReason(root, 'general');

    expect(shown(root, '[data-field-error]')).toBe(false);
    expect(root.querySelector('[name="email"]')?.hasAttribute('aria-invalid')).toBe(false);
    expect(shown(root, '[data-status]')).toBe(false);
  });
});

describe('feedback on a contact message', () => {
  it('marks the email field and puts the message under it', () => {
    const root = form();
    flagEmail(root, 'That address looks wrong');

    expect(root.querySelector('[name="email"]')?.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('[data-field-error]')?.textContent).toBe('That address looks wrong');
    expect(shown(root, '[data-field-error]')).toBe(true);
  });

  it('removes the mark once the message is cleared', () => {
    const root = form();
    flagEmail(root, 'That address looks wrong');
    flagEmail(root, '');

    expect(root.querySelector('[name="email"]')?.hasAttribute('aria-invalid')).toBe(false);
    expect(root.querySelector('[data-field-error]')?.textContent).toBe('');
    expect(shown(root, '[data-field-error]')).toBe(false);
  });

  it('shows the outcome with its kind, and hides it when there is nothing to say', () => {
    const root = form();
    say(root, 'success', 'Sent');
    expect(root.querySelector('[data-status]')?.getAttribute('data-kind')).toBe('success');
    expect(root.querySelector('[data-status]')?.textContent).toBe('Sent');
    expect(shown(root, '[data-status]')).toBe(true);

    say(root, '', '');
    expect(shown(root, '[data-status]')).toBe(false);
  });

  it('treats only a rejected address as a problem with the email field', () => {
    expect(isEmailProblem({ success: false, message: 'x', code: 'email-syntax' })).toBe(true);
    expect(isEmailProblem({ success: false, message: 'x', code: 'email-domain' })).toBe(true);
    expect(isEmailProblem({ success: false, message: 'x', code: 'invalid-token' })).toBe(false);
    expect(isEmailProblem({ success: false, message: 'x' })).toBe(false);
    expect(isEmailProblem({ success: true, message: 'x', code: 'email-syntax' })).toBe(false);
  });
});
