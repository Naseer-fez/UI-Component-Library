// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('FormControls (Textarea, Select, Checkbox, Radio)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('Textarea & ShapedTextarea', () => {
    it('returns DOM element by default and ComponentReference when reference: false', () => {
      const domEl = UI.createTextarea('rectangle', {
        placeholder: 'Enter notes',
        rows: 5,
        cols: 40,
      });
      expect(domEl).toBeInstanceOf(HTMLElement);
      expect(domEl.tagName).toBe('DIV');
      const ta = domEl.querySelector('textarea');
      expect(ta).toBeTruthy();
      expect(ta.placeholder).toBe('Enter notes');
      expect(ta.rows).toBe(5);
      expect(ta.cols).toBe(40);

      const ref = UI.createTextarea('pill', {
        reference: false,
        name: 'bio',
        wrap: 'hard',
        resize: 'both',
        maxLength: 200,
        minLength: 5,
        value: 'Hello',
        fill: '#1e293b',
        stroke: { colors: '#38bdf8', widths: 2 },
      });
      expect(typeof ref.getTextareaElement).toBe('function');
      expect(ref.getTextareaElement().wrap).toBe('hard');
      expect(ref.getTextareaElement().style.resize).toBe('none');
      expect(ref.getElement().querySelector('.fw-textarea__resize-handle').style.cursor).toBe('nwse-resize');
      expect(ref.getTextareaElement().maxLength).toBe(200);
      expect(ref.getTextareaElement().minLength).toBe(5);
      expect(ref.getTextLength()).toBe(5);

      ref.setRows(8);
      ref.setCols(60);
      ref.setWrap('off');
      ref.setResize('none');
      ref.setValue('Updated text');
      expect(ref.getTextareaElement().rows).toBe(8);
      expect(ref.getTextareaElement().cols).toBe(60);
      expect(ref.getTextareaElement().wrap).toBe('off');
      expect(ref.getTextareaElement().style.resize).toBe('none');
      expect(ref.getValue()).toBe('Updated text');

      ref.destroy();
      expect(ref.getElement().querySelector('svg')).toBeNull();
    });

    it('supports container resizable boolean and custom drag handle resizing the shaped container', () => {
      const ref = UI.createTextarea('rectangle', {
        reference: false,
        resizable: true,
        dimensions: { width: 200, height: 100 },
        fill: '#1e293b',
        stroke: { colors: '#38bdf8', widths: 2 },
      });

      expect(ref.isResizable()).toBe(true);
      const handle = ref.getElement().querySelector('.fw-textarea__resize-handle');
      expect(handle).toBeTruthy();
      expect(handle.style.display).not.toBe('none');
      expect(ref.getTextareaElement().style.resize).toBe('none');

      // Simulate drag on the container resize handle
      handle.dispatchEvent(new MouseEvent('mousedown', { clientX: 200, clientY: 100, bubbles: true }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 280, clientY: 160 }));
      window.dispatchEvent(new MouseEvent('mouseup'));

      expect(ref.getElement().style.width).toBe('280px');
      expect(ref.getElement().style.height).toBe('160px');

      ref.setResizable(false);
      expect(ref.isResizable()).toBe(false);
      expect(handle.style.display).toBe('none');

      ref.destroy();
    });

    it('shows resize cursor on edge proximity and scales inner content with fitToContainer', () => {
      const ref = UI.createTextarea('rectangle', {
        reference: false,
        resizable: true,
        fitToContainer: true,
        minFontSize: 10,
        dimensions: { width: 200, height: 100 },
        fill: '#1e293b',
      });

      const el = ref.getElement();
      el.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100 });

      // Near bottom-right corner -> resize cursor
      el.dispatchEvent(new MouseEvent('mousemove', { clientX: 190, clientY: 92, bubbles: true }));
      expect(el.style.cursor).toBe('nwse-resize');

      // Away from corner -> default cursor cleared
      el.dispatchEvent(new MouseEvent('mousemove', { clientX: 50, clientY: 30, bubbles: true }));
      expect(el.style.cursor).toBe('');

      // Content wrap fills container
      const wrap = el.querySelector('.fw-input__content');
      expect(wrap.style.width).toBe('100%');
      expect(wrap.style.height).toBe('100%');

      ref.destroy();
    });

    it('rejects invalid wrap or resize via ErrorHandler', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createTextarea('rectangle', { wrap: 'invalid' })).toBeNull();
      expect(UI.createTextarea('rectangle', { resize: 'diagonal' })).toBeNull();
      expect(errSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('Select & ShapedSelect', () => {
    it('supports native <select> attributes, optgroups, and add/append/delete/popOption', () => {
      const ref = UI.createSelect('rectangle', {
        reference: false,
        name: 'country',
        placeholder: 'Choose one',
        label: { variant: 'gradient', content: 'Country', fill: { stops: ['#fde047', '#38bdf8'] } },
        options: [
          { value: 'us', label: 'United States' },
          { value: 'in', label: 'India' },
          {
            label: 'Europe',
            options: [
              { value: 'fr', label: 'France' },
              { value: 'de', label: 'Germany' },
            ],
          },
        ],
        fill: '#0f172a',
        stroke: { colors: '#64748b', widths: 1 },
      });

      const selectEl = ref.getSelectElement();
      expect(selectEl.tagName).toBe('SELECT');
      expect(selectEl.name).toBe('country');
      expect(selectEl.querySelectorAll('optgroup').length).toBe(1);
      expect(selectEl.querySelectorAll('option').length).toBe(5); // placeholder + 4 options

      ref.appendOption({ value: 'jp', label: 'Japan' });
      expect(ref.getOptions().length).toBe(4); // 2 top-level + 1 optgroup + 1 appended

      ref.addOption({ value: 'ca', label: 'Canada' }, 0);
      expect(ref.getOptions()[0].value).toBe('ca');

      ref.setValue('jp');
      expect(ref.getValue()).toBe('jp');

      const popped = ref.popOption();
      expect(popped.value).toBe('jp');

      const deleted = ref.deleteOption('us');
      expect(deleted.value).toBe('us');

      ref.setMultiple(true);
      expect(selectEl.multiple).toBe(true);
      ref.setValue(['in', 'fr']);
      expect(ref.getValue()).toEqual(['in', 'fr']);

      ref.clearOptions();
      expect(ref.getOptions().length).toBe(0);

      ref.destroy();
      expect(ref.getElement().querySelector('svg')).toBeNull();
    });
  });

  describe('Checkbox & ShapedCheckbox', () => {
    it('supports single-control mode with indeterminate and group mode with add/append/delete/pop', () => {
      const singleRef = UI.createCheckbox('circle', {
        reference: false,
        name: 'agree',
        label: 'I agree',
        checked: true,
        indeterminate: true,
      });
      const inputs = singleRef.getInputElements();
      expect(inputs.length).toBe(1);
      expect(inputs[0].type).toBe('checkbox');
      expect(inputs[0].checked).toBe(true);
      expect(inputs[0].indeterminate).toBe(true);
      expect(singleRef.getValue()).toBe(true);

      singleRef.setChecked(false);
      singleRef.setIndeterminate(false);
      expect(singleRef.getChecked()).toBe(false);
      expect(inputs[0].indeterminate).toBe(false);
      singleRef.destroy();

      const groupRef = UI.createCheckbox('hexagon', {
        reference: false,
        name: 'toppings',
        label: 'Toppings',
        direction: 'row',
        options: [
          { value: 'cheese', label: 'Cheese', checked: true },
          { value: 'olives', label: 'Olives' },
        ],
        fill: '#1e293b',
        stroke: { colors: '#38bdf8', widths: 2 },
      });
      expect(groupRef.getValue()).toEqual(['cheese']);

      groupRef.appendOption({ value: 'peppers', label: 'Peppers', checked: true });
      expect(groupRef.getValue()).toEqual(['cheese', 'peppers']);

      groupRef.addOption({ value: 'basil', label: 'Basil' }, 0);
      expect(groupRef.getOptions()[0].value).toBe('basil');

      const popped = groupRef.popOption();
      expect(popped.value).toBe('peppers');

      groupRef.deleteOption('cheese');
      expect(groupRef.getOptions().map((o) => o.value)).toEqual(['basil', 'olives']);

      groupRef.setValue(['basil', 'olives']);
      expect(groupRef.getValue()).toEqual(['basil', 'olives']);
      groupRef.destroy();
    });
  });

  describe('Radio & ShapedRadio', () => {
    it('supports radiogroup single-selection and add/append/delete/popOption', () => {
      const ref = UI.createRadio('pill', {
        reference: false,
        name: 'plan',
        label: { variant: 'glow', content: 'Select Plan' },
        options: [
          { value: 'free', label: 'Free' },
          { value: 'pro', label: 'Pro', checked: true },
        ],
        fill: '#111827',
        stroke: { colors: '#a855f7', widths: 2 },
      });

      expect(ref.getValue()).toBe('pro');
      ref.appendOption({ value: 'enterprise', label: 'Enterprise' });
      ref.setValue('enterprise');
      expect(ref.getValue()).toBe('enterprise');

      const inputs = ref.getInputElements();
      expect(inputs.filter((i) => i.checked).length).toBe(1);

      ref.addOption({ value: 'starter', label: 'Starter' }, 1);
      expect(ref.getOptions()[1].value).toBe('starter');

      const popped = ref.popOption();
      expect(popped.value).toBe('enterprise');

      ref.deleteOption('free');
      expect(ref.getOptions().map((o) => o.value)).toEqual(['starter', 'pro']);

      ref.destroy();
      expect(ref.getElement().querySelector('svg')).toBeNull();
    });
  });

  describe('UI.createInput delegation for textarea, select, checkbox, and radio', () => {
    it('routes UI.createInput({ type }) to Textarea, Select, Checkbox, and Radio with full APIs', () => {
      const taRef = UI.createInput('rectangle', {
        type: 'textarea',
        wrap: 'hard',
        resize: 'both',
        rows: 4,
        reference: false,
      });
      expect(typeof taRef.setWrap).toBe('function');
      expect(taRef.getTextareaElement().tagName).toBe('TEXTAREA');
      expect(taRef.getTextareaElement().style.resize).toBe('none');
      expect(taRef.getElement().querySelector('.fw-textarea__resize-handle').style.cursor).toBe('nwse-resize');
      taRef.destroy();

      const selRef = UI.createInput('pill', {
        type: 'select',
        options: ['Alpha', 'Beta'],
        reference: false,
      });
      expect(typeof selRef.appendOption).toBe('function');
      selRef.appendOption('Gamma');
      expect(selRef.getOptions().map((o) => o.value)).toEqual(['Alpha', 'Beta', 'Gamma']);
      selRef.destroy();

      const cbRef = UI.createInput('square', {
        type: 'checkbox',
        options: [{ value: 'a', label: 'A', checked: true }],
        reference: false,
      });
      expect(typeof cbRef.setIndeterminate).toBe('function');
      cbRef.appendOption({ value: 'b', label: 'B', checked: true });
      expect(cbRef.getValue()).toEqual(['a', 'b']);
      cbRef.destroy();

      const radRef = UI.createInput('circle', {
        type: 'radio',
        options: [
          { value: 'x', label: 'X' },
          { value: 'y', label: 'Y', checked: true },
        ],
        reference: false,
      });
      expect(radRef.getValue()).toBe('y');
      radRef.popOption();
      expect(radRef.getOptions().map((o) => o.value)).toEqual(['x']);
      radRef.destroy();
    });
  });
});
