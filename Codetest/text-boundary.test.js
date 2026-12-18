// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { UI } from '../UI.js';

describe('Text Boundary Containment & Auto-Resize (fitToContainer)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
  });

  it('enables fitToContainer by default on Text and disables it when fitToContainer: false', () => {
    const fitted = UI.createText('default', {
      content: 'Long text inside constrained box',
      dimensions: { width: 120, height: 40 },
      reference: false,
    });
    const el = fitted.getElement();
    expect(fitted.getFitToContainer()).toBe(true);
    expect(el.classList.contains('fw-text--fit-container')).toBe(true);
    expect(el.style.maxWidth).toBe('120px');
    expect(el.style.maxHeight).toBe('40px');
    expect(el.style.overflow).toBe('hidden');
    expect(el.style.textOverflow).toBe('ellipsis');
    expect(el.style.overflowWrap).toBe('break-word');

    fitted.setFitToContainer(false);
    expect(fitted.getFitToContainer()).toBe(false);
    expect(el.classList.contains('fw-text--fit-container')).toBe(false);
    expect(el.style.overflow).toBe('');

    const optOut = UI.createText('default', {
      content: 'Unconstrained text',
      dimensions: { width: 120 },
      fitToContainer: false,
    });
    expect(optOut.classList.contains('fw-text--fit-container')).toBe(false);
    expect(optOut.style.overflow).toBe('');
  });

  it('automatically shrinks font-size to fit container bounds down to minFontSize', () => {
    const ref = UI.createText('default', {
      content: 'Overflowing headline text',
      dimensions: { width: 100, height: 30 },
      typography: { fontSize: '24px' },
      minFontSize: 10,
      reference: false,
    });
    const el = ref.getElement();

    // Simulate browser layout overflow when fontSize > 12px
    Object.defineProperty(el, 'scrollWidth', {
      configurable: true,
      get() {
        const fs = parseFloat(el.style.fontSize) || 24;
        return fs > 12 ? 220 : 90;
      },
    });
    Object.defineProperty(el, 'scrollHeight', {
      configurable: true,
      get() {
        const fs = parseFloat(el.style.fontSize) || 24;
        return fs > 12 ? 48 : 24;
      },
    });

    ref.setText('Overflowing headline text');
    const fittedSize = parseFloat(el.style.fontSize);
    expect(fittedSize).toBeGreaterThanOrEqual(10);
    expect(fittedSize).toBeLessThanOrEqual(12.5);
    expect(el.dataset.fwFitFont).toBe('1');

    // Toggling off restores original fontSize
    ref.setFitToContainer(false);
    expect(el.style.fontSize).toBe('24px');
  });

  it('constrains text inside ShapedButton and ShapedCard safe zones by default', () => {
    const btnRef = UI.createButton('hexagon', {
      content: 'Deploy Application Now',
      dimensions: { width: 140, height: 60 },
      reference: false,
    });
    const label = btnRef.getElement().querySelector('.fw-btn__label');
    expect(btnRef.getFitToContainer()).toBe(true);
    expect(label.classList.contains('fw-text--fit-container')).toBe(true);
    expect(label.style.overflow).toBe('hidden');
    expect(parseFloat(label.style.maxWidth)).toBeLessThan(140);

    const cardRef = UI.createCard('pill', {
      content: { variant: 'gradient', content: 'Card Text', fill: { stops: ['#fff', '#000'] } },
      dimensions: { width: 160, height: 60 },
      reference: false,
    });
    const textEl = cardRef.getElement().querySelector('.fw-text');
    expect(textEl.classList.contains('fw-text--fit-container')).toBe(true);
    expect(textEl.style.overflow).toBe('hidden');

    btnRef.destroy();
    cardRef.destroy();
  });

  it('allows opting out via fitToContainer: false on Button or nested Text config', () => {
    const btnRef = UI.createButton('rectangle', {
      content: { variant: 'default', content: 'Free Text', fitToContainer: false },
      dimensions: { width: 140, height: 50 },
      reference: false,
    });
    const textEl = btnRef.getElement().querySelector('.fw-text');
    expect(textEl.classList.contains('fw-text--fit-container')).toBe(false);
    expect(textEl.style.overflow).toBe('');
    btnRef.destroy();
  });
});
