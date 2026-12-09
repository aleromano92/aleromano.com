import { motion } from './motion';
import { initPageMorph } from './page-morph';
import { initCardSpotlight } from './spotlight';
import { readStored, writeStored } from './storage';
import { currentTheme, otherTheme, THEME_CHANGE_EVENT, THEME_KEY, type Theme } from './theme';

const NOTICE_DISMISSED_KEY = 'not-a-cookie-banner-dismissed';
const NOTICE_DELAY_MS = 1000;
const LANGUAGE_KEY = 'preferred-language';
const OVER_SCENE_SCROLL_LIMIT = 8;

const root = document.documentElement;

function syncHeader(header: HTMLElement): void {
  header.toggleAttribute('data-over', header.hasAttribute('data-scene') && window.scrollY < OVER_SCENE_SCROLL_LIMIT);
}

function menu(): HTMLElement | null {
  return document.getElementById('site-menu');
}

function menuIsOpen(): boolean {
  return menu()?.hasAttribute('data-open') ?? false;
}

function setMenu(open: boolean): void {
  menu()?.toggleAttribute('data-open', open);
  root.toggleAttribute('data-menu-open', open);
  document.querySelectorAll<HTMLElement>('.menu-btn').forEach((button) => {
    button.setAttribute('aria-expanded', String(open));
    button.textContent = (open ? button.dataset.labelOpen : button.dataset.labelClosed) ?? '';
  });
}

function applyTheme(theme: Theme): void {
  root.setAttribute('data-theme', theme);
  writeStored(THEME_KEY, theme);
  document.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT));
}

function toggleTheme(origin: Element): void {
  const next = otherTheme(currentTheme());
  if (!document.startViewTransition || !motion().allowed()) {
    applyTheme(next);
    return;
  }
  const box = origin.getBoundingClientRect();
  root.style.setProperty('--vx', `${box.left + box.width / 2}px`);
  root.style.setProperty('--vy', `${box.top + box.height / 2}px`);
  root.setAttribute('data-vt', 'theme');
  const done = () => root.removeAttribute('data-vt');
  document.startViewTransition(() => applyTheme(next)).finished.then(done, done);
}

function syncMotionButtons(): void {
  document.querySelectorAll('[data-toggle-motion]').forEach((button) => {
    button.setAttribute('aria-pressed', String(motion().paused()));
  });
}

function initNotice(): void {
  const notice = document.querySelector<HTMLElement>('[data-notice]');
  if (!notice) return;
  let opener: HTMLElement | null = null;

  const close = () => {
    notice.hidden = true;
    writeStored(NOTICE_DISMISSED_KEY, 'true');
    opener?.focus();
    opener = null;
  };

  if (notice.hasAttribute('data-auto') && !readStored(NOTICE_DISMISSED_KEY)) {
    window.setTimeout(() => {
      notice.hidden = false;
    }, NOTICE_DELAY_MS);
  }

  document.querySelectorAll<HTMLElement>('[data-open-notice]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      opener = link;
      notice.hidden = false;
      notice.querySelector<HTMLElement>('[data-close]')?.focus();
    });
  });
  notice.querySelector('[data-close]')?.addEventListener('click', close);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !notice.hidden && !menuIsOpen()) close();
  });
}

function initDialogs(): void {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target instanceof HTMLDialogElement) {
      const box = target.getBoundingClientRect();
      const outside =
        event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
      if (outside) target.close();
      return;
    }
    target.closest('[data-close]')?.closest('dialog')?.close();
  });
}

function initMenu(): void {
  document.querySelectorAll('.menu-btn').forEach((button) => {
    button.addEventListener('click', () => setMenu(!menuIsOpen()));
  });
  document.addEventListener('click', (event) => {
    if (menuIsOpen() && event.target instanceof Element && !event.target.closest('[data-header]')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menuIsOpen()) return;
    setMenu(false);
    document.querySelector<HTMLElement>('.menu-btn')?.focus();
  });
}

function initHeader(): void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  const sync = () => syncHeader(header);
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}

function initToggles(): void {
  document.querySelectorAll('[data-toggle-theme]').forEach((button) => {
    button.addEventListener('click', () => toggleTheme(button));
  });
  document.querySelectorAll('[data-toggle-motion]').forEach((button) => {
    button.addEventListener('click', () => {
      motion().setPaused(!motion().paused());
      syncMotionButtons();
    });
  });
  syncMotionButtons();
}

function initLanguageLinks(): void {
  document.querySelectorAll<HTMLElement>('[data-language]').forEach((link) => {
    link.addEventListener('click', () => writeStored(LANGUAGE_KEY, link.dataset.language ?? ''));
  });
}

function initSkipLink(): void {
  document.querySelector('[data-skip]')?.addEventListener('click', (event) => {
    const main = document.getElementById('content');
    if (!main) return;
    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: 'start' });
  });
}

export function initChrome(): void {
  initHeader();
  initNotice();
  initMenu();
  initToggles();
  initDialogs();
  initLanguageLinks();
  initSkipLink();
  initCardSpotlight();
  initPageMorph();
}
