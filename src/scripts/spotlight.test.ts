import { parseHTML } from 'linkedom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initCardSpotlight, spotlightPlace } from './spotlight';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the spotlight on a card', () => {
  it('sits where the pointer is, measured from the corner of the card', () => {
    expect(spotlightPlace({ clientX: 340, clientY: 215.6 }, { left: 300, top: 200 })).toEqual({ x: '40px', y: '16px' });
    expect(spotlightPlace({ clientX: 300, clientY: 200 }, { left: 300, top: 200 })).toEqual({ x: '0px', y: '0px' });
  });

  it('follows the pointer over every card that asks for it, and no other element', () => {
    const { document, Event } = parseHTML('<ul><li data-spot id="a"></li><li id="b"></li><li data-spot id="c"></li></ul>');
    vi.stubGlobal('document', document);
    const cards = ['a', 'b', 'c'].map((id) => document.getElementById(id) as unknown as HTMLElement);
    cards.forEach((card) => {
      card.getBoundingClientRect = () => ({ left: 100, top: 50 }) as DOMRect;
    });

    initCardSpotlight();
    cards.forEach((card) => {
      const move = new Event('pointermove') as unknown as { clientX: number; clientY: number };
      move.clientX = 130;
      move.clientY = 75;
      card.dispatchEvent(move as unknown as Event);
    });

    expect(cards[0].style.getPropertyValue('--mx')).toBe('30px');
    expect(cards[0].style.getPropertyValue('--my')).toBe('25px');
    expect(cards[1].style.getPropertyValue('--mx')).toBe('');
    expect(cards[2].style.getPropertyValue('--mx')).toBe('30px');
  });
});
