import { motion } from './motion';

const TICKER_COPIES = 3;
const KEY_MIN = 36;
const KEY_SPREAD = 44;
const AFTER_COMMAND = 280;
const BETWEEN_LINES = 120;

function initTicker(): void {
  for (const track of document.querySelectorAll('[data-ticker] .ticker-track')) {
    const list = track.firstElementChild;
    if (!list) continue;
    for (let copy = 0; copy < TICKER_COPIES; copy++) {
      const clone = list.cloneNode(true) as Element;
      clone.setAttribute('aria-hidden', 'true');
      clone.removeAttribute('aria-label');
      track.append(clone);
    }
  }
}

function initCardSpotlight(): void {
  for (const card of document.querySelectorAll<HTMLElement>('[data-spot]')) {
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - box.left}px`);
      card.style.setProperty('--my', `${event.clientY - box.top}px`);
    });
  }
}

function revealLines(terminal: Element): void {
  terminal.querySelectorAll('.log li').forEach((line, index) => {
    window.setTimeout(() => line.classList.add('on'), index * BETWEEN_LINES);
  });
}

function typeCommand(terminal: Element): void {
  const command = terminal.querySelector<HTMLElement>('[data-type]');
  if (!command) return;
  const text = command.dataset.type ?? '';
  let typed = 0;
  terminal.setAttribute('data-armed', '');
  command.textContent = '';
  const type = (): void => {
    typed += 1;
    command.textContent = text.slice(0, typed);
    if (typed < text.length) window.setTimeout(type, KEY_MIN + Math.random() * KEY_SPREAD);
    else window.setTimeout(() => revealLines(terminal), AFTER_COMMAND);
  };
  type();
}

function initTerminal(): void {
  if (!('IntersectionObserver' in window)) return;
  const once = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        once.unobserve(entry.target);
        if (motion().allowed()) typeCommand(entry.target);
      }
    },
    { threshold: 0.6 },
  );
  for (const terminal of document.querySelectorAll('[data-term]')) once.observe(terminal);
}

export { initCardSpotlight };

export function initHome(): void {
  initTicker();
  initCardSpotlight();
  initTerminal();
}
