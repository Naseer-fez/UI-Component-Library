// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, Identifiers, Css } from '../UI.js';

describe('Refactored Gateway, Identifiers, Css, Text dimensions, and Button text fallback', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('uses proper default values for UI.createText() with omitted arguments and auto-appends DOM element to body', () => {
    const el = UI.createText();
    expect(el).toBeInstanceOf(HTMLElement);
    expect(document.body.contains(el)).toBe(true);
    expect(el.tagName).toBe('SPAN');
    expect(el.className).toContain('fw-text');
    expect(el.className).toContain('fw-text--default');
    expect(el.textContent).toBe('');
  });

  it('applies Identifiers (id, className, name) on Button and Text and registers lookup', () => {
    const btn = UI.createButton('pizza', {
      content: 'Identified',
      reference: false,
      identifiers: { id: 'order-btn', className: 'primary-cta', name: 'orderButton' },
    });
    expect(btn).toBeTruthy();
    const btnEl = btn.getElement();
    expect(btnEl.id).toBe('order-btn');
    expect(btnEl.getAttribute('name')).toBe('orderButton');
    expect(btnEl.className).toContain('fw-btn');
    expect(btnEl.className).toContain('primary-cta');
    expect(Identifiers.get('order-btn')).toBeTruthy();
    expect(Identifiers.get('orderButton')).toBeTruthy();

    const txt = UI.createText('default', {
      content: 'Title',
      reference: false,
      identifiers: { id: 'hero-title', className: 'headline', name: 'heroText' },
    });
    expect(txt).toBeTruthy();
    const txtEl = txt.getElement();
    expect(txtEl.id).toBe('hero-title');
    expect(txtEl.getAttribute('name')).toBe('heroText');
    expect(txtEl.className).toContain('fw-text');
    expect(txtEl.className).toContain('headline');
    expect(Identifiers.get('hero-title')).toBeTruthy();

    btn.destroy();
    expect(Identifiers.get('order-btn')).toBeNull();
    txt.destroy();
    expect(Identifiers.get('hero-title')).toBeNull();
  });

  it('applies inline Css (object and string) on Button and Text without wiping framework styles', () => {
    const btn = UI.createButton('pizza', {
      content: 'Styled',
      reference: false,
      dimensions: { width: 160, height: 70 },
      css: { marginTop: '12px', '--custom-token': '42px' },
    });
    expect(btn).toBeTruthy();
    const btnEl = btn.getElement();
    expect(btnEl.style.width).toBe('160px');
    expect(btnEl.style.marginTop).toBe('12px');
    expect(btnEl.style.getPropertyValue('--custom-token')).toBe('42px');

    btn.setCss('padding: 8px; opacity: 0.9;');
    expect(btnEl.style.padding).toBe('8px');
    expect(btnEl.style.opacity).toBe('0.9');

    const txtEl = UI.createText('default', {
      content: 'Inline CSS',
      css: 'letter-spacing: 2px; border-bottom: 1px solid red;',
    });
    expect(txtEl).toBeInstanceOf(HTMLElement);
    expect(txtEl.style.letterSpacing).toBe('2px');
    expect(txtEl.style.borderBottom).toBe('1px solid red');
    expect(Css.normalize(null)).toEqual({});
  });

  it('supports size and width manipulation on Text via dimensions and layout', () => {
    const txt = UI.createText('default', {
      content: 'Sized Text',
      reference: false,
      dimensions: { width: 240, minWidth: 100, maxWidth: '90%', height: 48 },
    });
    expect(txt).toBeTruthy();
    const el = txt.getElement();
    expect(el.style.width).toBe('240px');
    expect(el.style.minWidth).toBe('100px');
    expect(el.style.maxWidth).toBe('90%');
    expect(el.style.height).toBe('48px');

    txt.setDimensions({ width: 320, maxHeight: 120 });
    expect(el.style.width).toBe('320px');
    expect(el.style.maxHeight).toBe('120px');

    txt.setLayout({ width: '50%', minHeight: 24 });
    expect(el.style.width).toBe('50%');
    expect(el.style.minHeight).toBe('24px');
  });

  it('handles Button text errors by logging error and falling back to string or empty on null', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const btn = UI.createButton('pizza', {
      reference: false,
      content: { variant: 'nonexistent-variant', content: 'Fallback' },
    });
    expect(btn).toBeTruthy();
    expect(errSpy).toHaveBeenCalled();
    const label = btn.getElement().querySelector('.fw-btn__label');
    expect(label.textContent).toBe('[object Object]');

    errSpy.mockClear();
    btn.setText(null);
    expect(errSpy).toHaveBeenCalled();
    expect(label.textContent).toBe('');
    expect(label.hidden).toBe(true);

    errSpy.mockClear();
    btn.setText('Direct String');
    expect(errSpy).not.toHaveBeenCalled();
    expect(label.textContent).toBe('Direct String');
    expect(label.hidden).toBe(false);

    errSpy.mockRestore();
  });
});
