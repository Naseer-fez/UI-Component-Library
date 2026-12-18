// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('Banner component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('creates all 4 banner variants (success, failure, pending, pause) in light mode by default', () => {
    const variants = ['success', 'failure', 'pending', 'pause'];
    for (const variant of variants) {
      const el = UI.createBanner(variant, { content: `${variant} message` });
      expect(el).toBeInstanceOf(HTMLElement);
      expect(el.classList.contains('fw-banner')).toBe(true);
      expect(el.classList.contains(`fw-banner--${variant}`)).toBe(true);
      expect(el.getAttribute('data-theme')).toBe('light');
      expect(el.querySelector('.fw-banner__content').textContent).toBe(`${variant} message`);
      expect(el.querySelector('.fw-banner__symbol')).not.toBeNull();
      expect(el.querySelector('.fw-banner__close')).not.toBeNull();
    }
  });

  it('swaps between light and dark mode easily via setTheme()', () => {
    const ref = UI.createBanner('success', {
      content: 'Saved',
      theme: 'light',
      reference: false,
    });
    const el = ref.getElement();
    expect(el.getAttribute('data-theme')).toBe('light');

    ref.setTheme('dark');
    expect(ref.getTheme()).toBe('dark');
    expect(el.getAttribute('data-theme')).toBe('dark');

    ref.setTheme('light');
    expect(ref.getTheme()).toBe('light');
    expect(el.getAttribute('data-theme')).toBe('light');
  });

  it('supports hover/press states and pop-up animation', () => {
    const ref = UI.createBanner('pending', {
      content: 'Processing...',
      animation: 'pop',
      reference: false,
    });
    const el = ref.getElement();
    expect(el.classList.contains('fw-banner--interactive')).toBe(true);
    expect(el.classList.contains('fw-banner--anim-pop')).toBe(true);

    el.dispatchEvent(new Event('pointerdown'));
    expect(el.classList.contains('fw-banner--pressed')).toBe(true);

    el.dispatchEvent(new Event('pointerup'));
    expect(el.classList.contains('fw-banner--pressed')).toBe(false);

    ref.setAnimation('none');
    expect(el.classList.contains('fw-banner--anim-pop')).toBe(false);
  });

  it('closes and destroys the banner when the close button is pressed', () => {
    const onClose = vi.fn();
    const el = UI.createBanner('failure', {
      content: 'Error occurred',
      animation: 'none',
      onClose,
    });
    expect(document.body.contains(el)).toBe(true);

    const closeBtn = el.querySelector('.fw-banner__close');
    closeBtn.click();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.body.contains(el)).toBe(false);
  });

  it('supports nested native HTML elements and framework Text components', () => {
    const badge = document.createElement('strong');
    badge.textContent = 'Alert: ';

    const el = UI.createBanner('pause', {
      content: [
        badge,
        { variant: 'default', content: 'Paused by user' },
      ],
    });

    const contentEl = el.querySelector('.fw-banner__content');
    expect(contentEl.querySelector('strong').textContent).toBe('Alert: ');
    expect(contentEl.textContent).toContain('Paused by user');
  });

  it('fails gracefully via ErrorHandler on invalid theme or animation', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const badTheme = UI.createBanner('success', { theme: 'neon' });
    const badAnim = UI.createBanner('success', { animation: 'unknown' });

    expect(badTheme).toBeNull();
    expect(badAnim).toBeNull();
    expect(errSpy).toHaveBeenCalledTimes(2);
    errSpy.mockRestore();
  });
});
