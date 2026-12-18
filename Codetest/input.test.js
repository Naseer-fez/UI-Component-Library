// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('Input Parent & ShapedInput Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
  });

  it('follows Rules.md return mode (DOM element by default, ComponentReference when reference: false)', () => {
    const domEl = UI.createInput('pill', {
      placeholder: 'Search...',
    });
    expect(domEl).toBeInstanceOf(HTMLElement);
    expect(domEl.classList.contains('fw-input')).toBe(true);
    expect(domEl.classList.contains('fw-input--pill')).toBe(true);
    expect(domEl.querySelector('input.fw-input__field')).not.toBeNull();

    const ref = UI.createInput('hexagon', {
      placeholder: 'API Key',
      reference: false,
    });
    expect(ref).not.toBeInstanceOf(HTMLElement);
    expect(typeof ref.getValue).toBe('function');
    expect(typeof ref.setShape).toBe('function');
    expect(ref.getElement().classList.contains('fw-input--hexagon')).toBe(true);
    ref.destroy();
  });

  it('supports all HTML input types, attributes, and textarea', () => {
    const numRef = UI.createInput('rectangle', {
      type: 'number',
      min: 0,
      max: 100,
      step: 5,
      value: 25,
      required: true,
      readOnly: false,
      name: 'quantity',
      reference: false,
    });
    const field = numRef.getInputElement();
    expect(field.type).toBe('number');
    expect(field.min).toBe('0');
    expect(field.max).toBe('100');
    expect(field.step).toBe('5');
    expect(field.required).toBe(true);
    expect(numRef.getValue()).toBe('25');

    numRef.setValue(40);
    expect(numRef.getValue()).toBe('40');

    expect(numRef.setType('textarea')).toBe(true);
    expect(numRef.getInputElement().tagName).toBe('TEXTAREA');
    expect(numRef.getValue()).toBe('40');

    const checkRef = UI.createInput('square', {
      type: 'checkbox',
      checked: true,
      reference: false,
    });
    expect(checkRef.getValue()).toBe(true);
    checkRef.setValue(false);
    expect(checkRef.getValue()).toBe(false);

    numRef.destroy();
    checkRef.destroy();
  });

  it('supports disabling text box visibility (showInput: false) while keeping wrapper active', () => {
    const onKeyDown = vi.fn();
    const ref = UI.createInput('pill', {
      showInput: false,
      value: 'hidden-token',
      actions: { keyDown: onKeyDown },
      reference: false,
    });

    const el = ref.getElement();
    const field = ref.getInputElement();

    expect(el.classList.contains('fw-input--no-box')).toBe(true);
    expect(field.style.display).toBe('none');
    expect(field.getAttribute('aria-hidden')).toBe('true');
    expect(ref.getValue()).toBe('hidden-token');

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onKeyDown).toHaveBeenCalledTimes(1);

    ref.setShowInput(true);
    expect(el.classList.contains('fw-input--no-box')).toBe(false);
    expect(field.style.display).toBe('');
    expect(field.hasAttribute('aria-hidden')).toBe(false);

    ref.destroy();
  });

  it('triggers hover, keypress, enter, input, and change actions', () => {
    const onHover = vi.fn();
    const onEnter = vi.fn();
    const onInput = vi.fn();

    const ref = UI.createInput('rectangle', {
      actions: {
        hover: onHover,
        enter: onEnter,
        input: onInput,
      },
      behaviour: { hoverPull: true, ripple: true },
      reference: false,
    });

    const el = ref.getElement();
    const field = ref.getInputElement();

    el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    expect(onHover).toHaveBeenCalledTimes(1);

    field.value = 'hello';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onInput).toHaveBeenCalledTimes(1);

    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onEnter).toHaveBeenCalledTimes(1);

    ref.destroy();
  });

  it('rejects unsupported input types cleanly via ErrorHandler', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = UI.createInput('rectangle', { type: 'not-a-real-type' });
    expect(res).toBeNull();
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });
});
