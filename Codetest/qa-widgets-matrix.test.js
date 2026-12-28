// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { UI } from '../UI.js';
import { VALID_INPUT_TYPES } from '../Components/Input/Input.js';
import { Identifiers } from '../Components/Core/Identifiers.js';

function readFrameworkFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), '..', relPath), 'utf8');
}

describe('QA Widgets Permutation & Stress Matrix (Agent 4)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.className = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
    document.body.className = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.className = '';
  });

  // =========================================================================
  // 1. Form Matrix
  // =========================================================================
  describe('1. Form Matrix', () => {
    it('dispatches unified events, actions, and on* for submit, reset, change, input, and capture-phase invalid', () => {
      const counts = {
        onSubmit: vi.fn(),
        actionSubmit: vi.fn(),
        eventSubmit: vi.fn(),
        onReset: vi.fn(),
        actionReset: vi.fn(),
        eventReset: vi.fn(),
        onChange: vi.fn(),
        actionChange: vi.fn(),
        eventChange: vi.fn(),
        onInput: vi.fn(),
        actionInput: vi.fn(),
        eventInput: vi.fn(),
        onInvalid: vi.fn(),
        actionInvalid: vi.fn(),
        eventInvalid: vi.fn(),
      };

      const formRef = UI.createForm('default', {
        reference: false,
        onSubmit: counts.onSubmit,
        onReset: counts.onReset,
        onChange: counts.onChange,
        onInput: counts.onInput,
        onInvalid: counts.onInvalid,
        actions: {
          submit: counts.actionSubmit,
          reset: counts.actionReset,
          change: counts.actionChange,
          input: counts.actionInput,
          invalid: counts.actionInvalid,
        },
        events: {
          submit: counts.eventSubmit,
          reset: counts.eventReset,
          change: counts.eventChange,
          input: counts.eventInput,
          invalid: counts.eventInvalid,
        },
        children: [
          {
            component: 'input',
            variant: 'rectangle',
            attributes: { name: 'email', required: true, value: 'ada@example.com' },
          },
        ],
      });

      const formEl = formRef.getFormElement();
      const emailEl = formEl.querySelector('input[name="email"]');

      const submitEv = new Event('submit', { bubbles: true, cancelable: true });
      formEl.dispatchEvent(submitEv);
      expect(submitEv.defaultPrevented).toBe(true);
      expect(counts.onSubmit).toHaveBeenCalledTimes(1);
      expect(counts.actionSubmit).toHaveBeenCalledTimes(1);
      expect(counts.eventSubmit).toHaveBeenCalledTimes(1);
      expect(counts.eventSubmit.mock.calls[0][1]).toEqual({ email: 'ada@example.com' });
      expect(counts.eventSubmit.mock.calls[0][2]).toBe(formRef);

      emailEl.dispatchEvent(new Event('input', { bubbles: true }));
      expect(counts.onInput).toHaveBeenCalledTimes(1);
      expect(counts.actionInput).toHaveBeenCalledTimes(1);
      expect(counts.eventInput).toHaveBeenCalledTimes(1);

      emailEl.dispatchEvent(new Event('change', { bubbles: true }));
      expect(counts.onChange).toHaveBeenCalledTimes(1);
      expect(counts.actionChange).toHaveBeenCalledTimes(1);
      expect(counts.eventChange).toHaveBeenCalledTimes(1);

      // 'invalid' does NOT bubble; Form must catch it in capture phase
      emailEl.value = '';
      emailEl.dispatchEvent(new Event('invalid', { bubbles: false }));
      expect(counts.onInvalid).toHaveBeenCalledTimes(1);
      expect(counts.actionInvalid).toHaveBeenCalledTimes(1);
      expect(counts.eventInvalid).toHaveBeenCalledTimes(1);

      formEl.dispatchEvent(new Event('reset', { bubbles: true }));
      expect(counts.onReset).toHaveBeenCalledTimes(1);
      expect(counts.actionReset).toHaveBeenCalledTimes(1);
      expect(counts.eventReset).toHaveBeenCalledTimes(1);

      formRef.destroy();
    });

    it('honors preventDefault: true (default) vs preventDefault: false on submit', () => {
      const defaultRef = UI.createForm('default', { reference: false });
      const ev1 = new Event('submit', { bubbles: true, cancelable: true });
      defaultRef.getFormElement().dispatchEvent(ev1);
      expect(ev1.defaultPrevented).toBe(true);
      defaultRef.destroy();

      const explicitTrueRef = UI.createForm('default', { preventDefault: true, reference: false });
      const ev2 = new Event('submit', { bubbles: true, cancelable: true });
      explicitTrueRef.getFormElement().dispatchEvent(ev2);
      expect(ev2.defaultPrevented).toBe(true);
      explicitTrueRef.destroy();

      const falseRef = UI.createForm('default', { preventDefault: false, reference: false });
      const ev3 = new Event('submit', { bubbles: true, cancelable: true });
      falseRef.getFormElement().dispatchEvent(ev3);
      expect(ev3.defaultPrevented).toBe(false);
      falseRef.destroy();
    });

    it('supports getValues() and setValues() across text, textarea, single checkbox, checkbox group, radio group, single select, and multi-select', () => {
      const formRef = UI.createForm('default', {
        reference: false,
        children: [
          { component: 'input', variant: 'rectangle', attributes: { name: 'username', value: 'alice' } },
          { component: 'textarea', variant: 'rectangle', attributes: { name: 'bio', value: 'engineer' } },
          {
            component: 'checkbox',
            variant: 'rectangle',
            attributes: { name: 'terms', value: 'accepted', label: 'Accept', checked: false },
          },
          {
            component: 'checkbox',
            variant: 'rectangle',
            attributes: {
              name: 'skills',
              options: [
                { value: 'js', label: 'JS', checked: true },
                { value: 'css', label: 'CSS' },
                { value: 'html', label: 'HTML' },
              ],
            },
          },
          {
            component: 'radio',
            variant: 'pill',
            attributes: {
              name: 'tier',
              options: [
                { value: 'free', label: 'Free' },
                { value: 'pro', label: 'Pro', checked: true },
              ],
            },
          },
          {
            component: 'select',
            variant: 'rectangle',
            attributes: {
              name: 'country',
              options: [
                { value: 'us', label: 'US', selected: true },
                { value: 'uk', label: 'UK' },
              ],
            },
          },
          {
            component: 'select',
            variant: 'rectangle',
            attributes: {
              name: 'regions',
              multiple: true,
              options: [
                { value: 'na', label: 'NA', selected: true },
                { value: 'eu', label: 'EU' },
                { value: 'apac', label: 'APAC' },
              ],
            },
          },
        ],
      });

      expect(formRef.getValues()).toEqual({
        username: 'alice',
        bio: 'engineer',
        skills: 'js',
        tier: 'pro',
        country: 'us',
        regions: 'na',
      });

      formRef.setValues({
        username: 'bob',
        bio: 'lead',
        terms: true,
        skills: ['css', 'html'],
        tier: 'free',
        country: 'uk',
        regions: ['eu', 'apac'],
      });

      expect(formRef.getValues()).toEqual({
        username: 'bob',
        bio: 'lead',
        terms: 'accepted',
        skills: ['css', 'html'],
        tier: 'free',
        country: 'uk',
        regions: ['eu', 'apac'],
      });

      // Uncheck single checkbox with false and clear multi-select with []
      formRef.setValues({ terms: false, regions: [] });
      expect(formRef.getValues()).toEqual({
        username: 'bob',
        bio: 'lead',
        skills: ['css', 'html'],
        tier: 'free',
        country: 'uk',
      });

      formRef.destroy();
    });

    it('supports checkValidity() and reportValidity() and cleans up on destroy()', () => {
      const formRef = UI.createForm('default', {
        identifiers: { id: 'qa-validity-form' },
        reference: false,
        children: [
          {
            component: 'input',
            variant: 'rectangle',
            attributes: { name: 'requiredField', required: true, value: '' },
          },
        ],
      });

      const formEl = formRef.getFormElement();
      const inputEl = formEl.querySelector('input[name="requiredField"]');
      const onInvalid = vi.fn();
      formRef.on('invalid', onInvalid);

      expect(formRef.checkValidity()).toBe(false);
      expect(formRef.reportValidity()).toBe(false);
      expect(onInvalid).toHaveBeenCalledTimes(2);

      inputEl.value = 'valid-now';
      expect(formRef.checkValidity()).toBe(true);
      expect(formRef.reportValidity()).toBe(true);

      formRef.destroy();
      expect(Identifiers.get('qa-validity-form')).toBeNull();
    });
  });

  // =========================================================================
  // 2. Input / Textarea Matrix
  // =========================================================================
  describe('2. Input / Textarea Matrix', () => {
    it('supports all VALID_INPUT_TYPES and delegated textarea/select/checkbox/radio via UI.createInput', () => {
      for (const type of VALID_INPUT_TYPES) {
        const ref = UI.createInput('rectangle', {
          type,
          name: `field-${type}`,
          reference: false,
        });
        expect(ref, `UI.createInput type=${type}`).not.toBeNull();
        if (type === 'checkbox' || type === 'radio') {
          const inputs = ref.getInputElements();
          expect(inputs.length).toBeGreaterThan(0);
          expect(inputs[0].type).toBe(type);
        } else {
          const field = ref.getInputElement();
          if (type === 'textarea') {
            expect(field.tagName).toBe('TEXTAREA');
          } else {
            expect(field.tagName).toBe('INPUT');
            expect(field.type).toBe(type);
          }
        }
        ref.destroy();
      }

      // Delegated types
      const delTa = UI.createInput('rectangle', { type: 'textarea', rows: 4, reference: false });
      expect(delTa.getTextareaElement().tagName).toBe('TEXTAREA');
      expect(typeof delTa.setWrap).toBe('function');
      delTa.destroy();

      const delSel = UI.createInput('pill', {
        type: 'select',
        options: ['One', 'Two'],
        reference: false,
      });
      expect(delSel.getSelectElement().tagName).toBe('SELECT');
      expect(typeof delSel.addOption).toBe('function');
      delSel.destroy();

      const delChk = UI.createInput('square', {
        type: 'checkbox',
        label: 'Check',
        checked: true,
        reference: false,
      });
      expect(delChk.getInputElements()[0].type).toBe('checkbox');
      expect(typeof delChk.setIndeterminate).toBe('function');
      delChk.destroy();

      const delRad = UI.createInput('circle', {
        type: 'radio',
        options: [{ value: 'a', label: 'A', checked: true }, 'b'],
        reference: false,
      });
      expect(delRad.getInputElements()[0].type).toBe('radio');
      expect(delRad.getValue()).toBe('a');
      delRad.destroy();
    });

    it('fires lowercase and camelCase keydown/keyup/keypress aliases on both actions and events without double-firing on Input & Textarea', () => {
      // 1) actions camelCase + lowercase combined -> camelCase wins, 1 call total
      const actCamel = { keyDown: vi.fn(), keyUp: vi.fn(), keyPress: vi.fn() };
      const actLower = { keydown: vi.fn(), keyup: vi.fn(), keypress: vi.fn() };
      const ref1 = UI.createInput('rectangle', {
        actions: { ...actCamel, ...actLower },
        reference: false,
      });
      const f1 = ref1.getInputElement();
      f1.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
      f1.dispatchEvent(new KeyboardEvent('keyup', { key: 'a', bubbles: true }));
      f1.dispatchEvent(new KeyboardEvent('keypress', { key: 'a', bubbles: true }));
      expect(actCamel.keyDown).toHaveBeenCalledTimes(1);
      expect(actCamel.keyUp).toHaveBeenCalledTimes(1);
      expect(actCamel.keyPress).toHaveBeenCalledTimes(1);
      expect(actLower.keydown).toHaveBeenCalledTimes(0);
      expect(actLower.keyup).toHaveBeenCalledTimes(0);
      expect(actLower.keypress).toHaveBeenCalledTimes(0);
      ref1.destroy();

      // 2) actions lowercase-only -> 1 call each
      const actOnlyLower = { keydown: vi.fn(), keyup: vi.fn(), keypress: vi.fn() };
      const ref2 = UI.createInput('rectangle', { actions: actOnlyLower, reference: false });
      const f2 = ref2.getInputElement();
      f2.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true }));
      f2.dispatchEvent(new KeyboardEvent('keyup', { key: 'b', bubbles: true }));
      f2.dispatchEvent(new KeyboardEvent('keypress', { key: 'b', bubbles: true }));
      expect(actOnlyLower.keydown).toHaveBeenCalledTimes(1);
      expect(actOnlyLower.keyup).toHaveBeenCalledTimes(1);
      expect(actOnlyLower.keypress).toHaveBeenCalledTimes(1);
      ref2.destroy();

      // 3) events camelCase-only on Input & Textarea -> 1 call each
      const evCamelInput = { keyDown: vi.fn(), keyUp: vi.fn(), keyPress: vi.fn() };
      const ref3 = UI.createInput('rectangle', { events: evCamelInput, reference: false });
      const f3 = ref3.getInputElement();
      f3.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }));
      f3.dispatchEvent(new KeyboardEvent('keyup', { key: 'c', bubbles: true }));
      f3.dispatchEvent(new KeyboardEvent('keypress', { key: 'c', bubbles: true }));
      expect(evCamelInput.keyDown).toHaveBeenCalledTimes(1);
      expect(evCamelInput.keyUp).toHaveBeenCalledTimes(1);
      expect(evCamelInput.keyPress).toHaveBeenCalledTimes(1);
      ref3.destroy();

      // 4) events lowercase-only AND combined on Textarea -> 1 call, no double-firing
      const evTaCamel = { keyDown: vi.fn(), keyUp: vi.fn(), keyPress: vi.fn() };
      const evTaLower = { keydown: vi.fn(), keyup: vi.fn(), keypress: vi.fn() };
      const taRef = UI.createTextarea('rectangle', {
        events: { ...evTaCamel, ...evTaLower },
        reference: false,
      });
      const taField = taRef.getTextareaElement();
      taField.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true }));
      taField.dispatchEvent(new KeyboardEvent('keyup', { key: 'd', bubbles: true }));
      taField.dispatchEvent(new KeyboardEvent('keypress', { key: 'd', bubbles: true }));
      expect(evTaCamel.keyDown).toHaveBeenCalledTimes(1);
      expect(evTaCamel.keyUp).toHaveBeenCalledTimes(1);
      expect(evTaCamel.keyPress).toHaveBeenCalledTimes(1);
      expect(evTaLower.keydown).toHaveBeenCalledTimes(0);
      expect(evTaLower.keyup).toHaveBeenCalledTimes(0);
      expect(evTaLower.keypress).toHaveBeenCalledTimes(0);
      taRef.destroy();

      // 5) setType('textarea') must NOT double-bind wrapper key listeners
      const swapKd = vi.fn();
      const swapRef = UI.createInput('rectangle', {
        type: 'text',
        actions: { keyDown: swapKd },
        reference: false,
      });
      expect(swapRef.setType('textarea')).toBe(true);
      swapRef.getInputElement().dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }));
      expect(swapKd).toHaveBeenCalledTimes(1);
      swapRef.destroy();
    });

    it('supports prefix/suffix, showInput, autoResize, setDisabled, setInvalid, setReadOnly', () => {
      const prefixNode = document.createElement('strong');
      prefixNode.textContent = '$';
      const inRef = UI.createInput('rectangle', {
        prefix: prefixNode,
        suffix: 'USD',
        showInput: false,
        value: '42',
        reference: false,
      });

      const el = inRef.getElement();
      expect(el.querySelector('.fw-input__prefix strong').textContent).toBe('$');
      expect(el.querySelector('.fw-input__suffix').textContent).toBe('USD');
      expect(el.classList.contains('fw-input--no-box')).toBe(true);
      expect(inRef.getInputElement().style.display).toBe('none');

      inRef.setShowInput(true);
      expect(el.classList.contains('fw-input--no-box')).toBe(false);
      expect(inRef.getInputElement().style.display).toBe('');

      expect(inRef.setDisabled(true)).toBe(inRef);
      expect(inRef.getInputElement().disabled).toBe(true);
      expect(el.getAttribute('aria-disabled')).toBe('true');
      inRef.setDisabled(false);
      expect(inRef.getInputElement().disabled).toBe(false);

      expect(inRef.setInvalid(true, 'err-msg')).toBe(inRef);
      expect(el.getAttribute('aria-invalid')).toBe('true');
      expect(inRef.getInputElement().getAttribute('aria-invalid')).toBe('true');
      expect(inRef.getInputElement().getAttribute('aria-errormessage')).toBe('err-msg');
      inRef.setInvalid(false);
      expect(el.hasAttribute('aria-invalid')).toBe(false);

      inRef.setReadOnly(true);
      expect(inRef.getInputElement().readOnly).toBe(true);
      inRef.setReadOnly(false);
      expect(inRef.getInputElement().readOnly).toBe(false);
      inRef.destroy();

      // Textarea autoResize
      const taRef = UI.createTextarea('rectangle', {
        autoResize: true,
        dimensions: { width: 240, height: 60 },
        reference: false,
      });
      const taField = taRef.getTextareaElement();
      Object.defineProperty(taField, 'scrollHeight', { configurable: true, get: () => 132 });
      taField.value = 'Line 1\nLine 2\nLine 3\nLine 4';
      taField.dispatchEvent(new Event('input', { bubbles: true }));
      expect(parseFloat(taRef.getElement().style.height)).toBeGreaterThanOrEqual(132);
      taRef.destroy();
    });
  });

  // =========================================================================
  // 3. Select / Checkbox / Radio Matrix
  // =========================================================================
  describe('3. Select / Checkbox / Radio Matrix', () => {
    it('supports Select optgroup (nested & flat), dynamic mutations, and single-fire events.change', () => {
      const onChange = vi.fn();
      const selRef = UI.createSelect('rectangle', {
        options: [
          { label: 'North America', options: [{ value: 'us', label: 'US' }, { value: 'ca', label: 'CA' }] },
          { value: 'fr', label: 'France', group: 'Europe' },
        ],
        events: { change: onChange },
        reference: false,
      });

      const selectEl = selRef.getSelectElement();
      expect(selectEl.querySelectorAll('optgroup').length).toBe(2);
      expect(selectEl.querySelectorAll('option').length).toBe(3);

      selRef.addOption({ value: 'jp', label: 'Japan' }, 0);
      expect(selRef.getOptions()[0].value).toBe('jp');
      expect(selRef.deleteOption('jp').value).toBe('jp');

      selRef.setOptions(['Alpha', 'Beta', 'Gamma']);
      expect(selRef.getOptions().map((o) => o.value)).toEqual(['Alpha', 'Beta', 'Gamma']);

      selectEl.value = 'Beta';
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      selectEl.dispatchEvent(new Event('change', { bubbles: false }));
      expect(onChange).toHaveBeenCalledTimes(2);

      selRef.clearOptions();
      expect(selRef.getOptions().length).toBe(0);
      selRef.destroy();
    });

    it('supports Checkbox single vs group mode, indeterminate, option mutations, and single-fire events.change', () => {
      const singleChange = vi.fn();
      const singleRef = UI.createCheckbox('circle', {
        label: 'Terms',
        indeterminate: true,
        events: { change: singleChange },
        reference: false,
      });
      const singleInput = singleRef.getInputElements()[0];
      expect(singleInput.indeterminate).toBe(true);
      singleRef.setIndeterminate(false);
      expect(singleInput.indeterminate).toBe(false);

      singleInput.checked = true;
      singleInput.dispatchEvent(new Event('change', { bubbles: true }));
      expect(singleChange).toHaveBeenCalledTimes(1);
      expect(singleRef.getValue()).toBe(true);
      singleRef.destroy();

      const groupChange = vi.fn();
      const groupRef = UI.createCheckbox('rectangle', {
        options: ['A', 'B'],
        events: { change: groupChange },
        reference: false,
      });
      groupRef.addOption({ value: 'c', label: 'C', indeterminate: true }, 1);
      expect(groupRef.getOptions().map((o) => o.value)).toEqual(['A', 'c', 'B']);
      expect(groupRef.getInputElements()[1].indeterminate).toBe(true);

      groupRef.setIndeterminate(true, 'B');
      expect(groupRef.getInputElements()[2].indeterminate).toBe(true);

      groupRef.deleteOption(0);
      expect(groupRef.getOptions().map((o) => o.value)).toEqual(['c', 'B']);

      groupRef.setOptions([{ value: 'x', label: 'X', checked: true }, 'y']);
      expect(groupRef.getValue()).toEqual(['x']);

      groupRef.getInputElements()[1].checked = true;
      groupRef.getInputElements()[1].dispatchEvent(new Event('change', { bubbles: true }));
      expect(groupChange).toHaveBeenCalledTimes(1);
      expect(groupRef.getValue()).toEqual(['x', 'y']);

      groupRef.clearOptions();
      expect(groupRef.getOptions().length).toBe(0);
      groupRef.destroy();
    });

    it('supports Radio single vs group mode, option mutations, and single-fire events.change', () => {
      const singleRef = UI.createRadio('circle', {
        label: 'Only choice',
        checked: false,
        reference: false,
      });
      expect(singleRef.getValue()).toBe(false);
      singleRef.setChecked(true);
      expect(singleRef.getValue()).toBe(true);
      singleRef.destroy();

      const groupChange = vi.fn();
      const groupRef = UI.createRadio('pill', {
        name: 'billing',
        options: [
          { value: 'monthly', label: 'Monthly', checked: true },
          { value: 'annual', label: 'Annual' },
        ],
        events: { change: groupChange },
        reference: false,
      });
      expect(groupRef.getValue()).toBe('monthly');

      groupRef.addOption('lifetime', 2);
      expect(groupRef.getOptions().map((o) => o.value)).toEqual(['monthly', 'annual', 'lifetime']);
      groupRef.deleteOption('annual');
      expect(groupRef.getOptions().map((o) => o.value)).toEqual(['monthly', 'lifetime']);

      const lifetimeInput = groupRef.getInputElements()[1];
      lifetimeInput.checked = true;
      lifetimeInput.dispatchEvent(new Event('change', { bubbles: true }));
      expect(groupChange).toHaveBeenCalledTimes(1);
      expect(groupRef.getValue()).toBe('lifetime');

      groupRef.setOptions([{ value: 'v1', label: 'V1', checked: true }, 'v2']);
      expect(groupRef.getValue()).toBe('v1');
      groupRef.clearOptions();
      expect(groupRef.getOptions().length).toBe(0);
      groupRef.destroy();
    });
  });

  // =========================================================================
  // 4. Text Matrix
  // =========================================================================
  describe('4. Text Matrix', () => {
    it('supports all semantic tags (h1-h6, p, span, label) and explicit typography overrides', () => {
      const tags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'label'];
      for (const tag of tags) {
        const ref = UI.createText('default', {
          tag,
          htmlFor: tag === 'label' ? 'target-id' : undefined,
          content: `Tag ${tag}`,
          typography: {
            lineHeight: 1.35,
            textAlign: 'center',
            textTransform: 'uppercase',
            fontStyle: 'italic',
            fontWeight: 700,
            fontSize: 22,
          },
          reference: false,
        });
        const el = ref.getElement();
        expect(el.tagName).toBe(tag.toUpperCase());
        expect(el.style.lineHeight).toBe('1.35');
        expect(el.style.textAlign).toBe('center');
        expect(el.style.textTransform).toBe('uppercase');
        expect(el.style.fontStyle).toBe('italic');
        expect(el.style.fontWeight).toBe('700');
        expect(el.style.fontSize).toBe('22px');
        if (tag === 'label') expect(el.htmlFor).toBe('target-id');
        ref.destroy();
      }
    });

    it('supports Outline, Shimmer, Typewriter (typing & clip), Glow, and Gradient variants', () => {
      vi.useFakeTimers();

      const outline = UI.createText('outline', { content: 'Outline', reference: false });
      expect(outline.getElement().classList.contains('fw-text--outline')).toBe(true);
      expect(outline.getElement().style.color).toBe('transparent');
      outline.destroy();

      const shimmer = UI.createText('shimmer', {
        content: 'Shimmer',
        behaviour: { shimmerDuration: 1800, reducedMotion: false },
        reference: false,
      });
      const shimEl = shimmer.getElement();
      expect(shimEl.classList.contains('fw-text--shimmer')).toBe(true);
      expect(shimEl.style.backgroundSize).toBe('220% 100%');
      expect(shimEl.style.getPropertyValue('--fw-text-shimmer-duration')).toBe('1800ms');
      shimmer.destroy();

      const glow = UI.createText('glow', { content: 'Glow', reference: false });
      expect(glow.getElement().classList.contains('fw-text--glow')).toBe(true);
      expect(glow.getElement().style.textShadow).toContain('rgba(56, 189, 248');
      glow.destroy();

      const gradient = UI.createText('gradient', { content: 'Grad', reference: false });
      expect(gradient.getElement().classList.contains('fw-text--gradient')).toBe(true);
      expect(gradient.getElement().style.backgroundImage).toContain('linear-gradient');
      gradient.destroy();

      const tw = UI.createText('typewriter', {
        content: 'Matrix',
        behaviour: { mode: 'typing', speed: 25, reducedMotion: false },
        reference: false,
      });
      expect(tw.getElement().textContent).toBe('');
      vi.advanceTimersByTime(100);
      expect(tw.getElement().textContent).toBe('Matr');
      vi.advanceTimersByTime(100);
      expect(tw.getElement().textContent).toBe('Matrix');
      tw.destroy();

      const twClip = UI.createText('typewriter', {
        content: 'Clip',
        behaviour: { mode: 'clip', speed: 25, reducedMotion: false },
        reference: false,
      });
      expect(twClip.getElement().classList.contains('fw-text--typewriter-clip')).toBe(true);
      vi.advanceTimersByTime(150);
      expect(twClip.getElement().textContent).toBe('Clip');
      twClip.destroy();
    });
  });

  // =========================================================================
  // 5. Banner Matrix
  // =========================================================================
  describe('5. Banner Matrix', () => {
    it('supports all variants (success, failure, pending, pause), size="fixed"|"compact"|"auto" + live setSize(), themes, and close()', () => {
      const variants = ['success', 'failure', 'pending', 'pause'];
      const sizes = ['fixed', 'compact', 'auto'];

      for (const variant of variants) {
        for (const size of sizes) {
          const ref = UI.createBanner(variant, {
            content: `${variant}-${size}`,
            size,
            animation: 'none',
            reference: false,
          });
          const el = ref.getElement();
          expect(el.classList.contains(`fw-banner--${variant}`)).toBe(true);
          expect(el.classList.contains(`fw-banner--size-${size}`)).toBe(true);
          expect(el.getAttribute('role')).toBe(variant === 'failure' ? 'alert' : 'status');

          ref.setSize('auto');
          expect(el.classList.contains('fw-banner--size-auto')).toBe(true);
          ref.setSize('compact');
          expect(el.classList.contains('fw-banner--size-compact')).toBe(true);
          ref.setTheme('dark');
          expect(el.getAttribute('data-theme')).toBe('dark');
          ref.close();
          expect(document.body.contains(el)).toBe(false);
        }
      }

      // Regression: setInvalid/setDisabled/setLink classes in _stateClasses must survive render(), setSize(), setAnimation(), setTheme()
      const invalidRef = UI.createBanner('success', {
        content: 'Saved',
        href: '/details',
        animation: 'none',
        reference: false,
      });
      const invalidEl = invalidRef.getElement();
      expect(invalidRef.setInvalid(true, 'err-1')).toBe(invalidRef);
      expect(invalidEl.classList.contains('fw-invalid')).toBe(true);
      expect(invalidEl.getAttribute('aria-invalid')).toBe('true');
      expect(invalidEl.getAttribute('aria-errormessage')).toBe('err-1');
      expect(invalidEl.classList.contains('fw-has-link')).toBe(true);

      invalidRef.setSize('compact');
      invalidRef.setAnimation('pop');
      invalidRef.setTheme('dark');
      invalidRef.setAttributes({ 'data-check': '1' });
      expect(invalidEl.classList.contains('fw-invalid')).toBe(true);
      expect(invalidEl.classList.contains('fw-has-link')).toBe(true);

      expect(invalidRef.setInvalid(false)).toBe(invalidRef);
      expect(invalidEl.classList.contains('fw-invalid')).toBe(false);
      expect(invalidEl.hasAttribute('aria-invalid')).toBe(false);
      invalidRef.destroy();

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createBanner('warning', { content: 'Unknown' })).toBeNull();
      expect(UI.createBanner('success', { content: 'Bad size', size: 'xl' })).toBeNull();
      expect(errSpy).toHaveBeenCalledTimes(2);
    });
  });

  // =========================================================================
  // 6. Table Matrix
  // =========================================================================
  describe('6. Table Matrix', () => {
    it('supports 2D arrays, object arrays with columns [{key, header?, fallback?}], live setData/setColumns, sorting re-render, empty state, and .fw-table__content overflow wrapper', () => {
      // 2D matrix mode + empty state toggle + overflow wrapper
      const tbl2d = UI.createTable('rectangle', {
        headers: ['Item', 'Score'],
        data: [
          ['Beta', 20],
          ['Alpha', 10],
        ],
        emptyText: 'No items',
      });
      const el2d = tbl2d.getElement();
      const contentWrap = el2d.querySelector('.fw-table__content');
      expect(contentWrap).not.toBeNull();
      expect(el2d.querySelector('.fw-table__empty').style.display).toBe('none');
      expect(tbl2d.getCell(0, 0).textContent).toBe('Beta');

      // Sorted update via setData
      tbl2d.setData([
        ['Alpha', 10],
        ['Beta', 20],
      ]);
      expect(tbl2d.getCell(0, 0).textContent).toBe('Alpha');

      // Empty state visible when cleared/empty
      tbl2d.setData([]);
      expect(el2d.querySelector('.fw-table__empty').style.display).toBe('');
      expect(el2d.querySelector('.fw-table__empty').textContent).toBe('No items');
      tbl2d.destroy();

      // Object-array projection with missing/null keys and omitted header
      const tblObj = UI.createTable('rectangle', {
        columns: [
          { key: 'user.name', header: 'Name', fallback: 'Anonymous' },
          { key: 'score', fallback: 0 }, // header omitted -> defaults to 'score'
        ],
        data: [
          { user: { name: 'Alice' }, score: 95 },
          { user: null, score: null },
          {},
        ],
      });
      expect(tblObj.getElement().querySelectorAll('.fw-table__header-cell')[1].textContent).toBe('score');
      expect(tblObj.getCell(0, 0).textContent).toBe('Alice');
      expect(tblObj.getCell(0, 1).textContent).toBe('95');
      expect(tblObj.getCell(1, 0).textContent).toBe('Anonymous');
      expect(tblObj.getCell(1, 1).textContent).toBe('0');
      expect(tblObj.getCell(2, 0).textContent).toBe('Anonymous');

      tblObj.setColumns([{ key: 'score', header: 'Points', fallback: 'N/A' }]);
      expect(tblObj.getColumnCount()).toBe(1);
      expect(tblObj.getCell(1, 0).textContent).toBe('N/A');

      tblObj.setData([{ score: 100 }]);
      expect(tblObj.getCell(0, 0).textContent).toBe('100');
      tblObj.destroy();

      const tableCss = readFrameworkFile('Components/Table/table.css');
      expect(tableCss).toMatch(/\.fw-table__content\s*\{[^}]*overflow-x:\s*auto/s);
    });
  });

  // =========================================================================
  // 7. Loader Matrix
  // =========================================================================
  describe('7. Loader Matrix', () => {
    it('covers variants (spinner, dots, bar) x sizes (sm, md, lg, numeric) x indeterminate x label/ariaLabel x theme x reduced-motion CSS', () => {
      const variants = ['spinner', 'dots', 'bar'];
      const sizes = ['sm', 'md', 'lg', 48];
      const themes = ['light', 'dark'];

      for (const variant of variants) {
        for (const size of sizes) {
          for (const indeterminate of [true, false]) {
            for (const theme of themes) {
              const ref = UI.createLoader(variant, {
                size,
                indeterminate,
                value: indeterminate ? null : 30,
                max: 60,
                label: 'Syncing',
                theme,
                reference: false,
              });
              expect(ref).not.toBeNull();
              const el = ref.getElement();
              expect(el.classList.contains(`fw-loader--${variant}`)).toBe(true);
              expect(el.getAttribute('role')).toBe('status');
              expect(el.getAttribute('aria-live')).toBe('polite');
              expect(el.getAttribute('aria-busy')).toBe('true');
              expect(el.getAttribute('aria-label')).toBe('Syncing');
              expect(el.getAttribute('data-theme')).toBe(theme);

              if (typeof size === 'number') {
                expect(el.style.getPropertyValue('--fw-loader-size')).toBe(`${size}px`);
              } else {
                expect(el.classList.contains(`fw-loader--${size}`)).toBe(true);
              }

              if (indeterminate) {
                expect(el.getAttribute('data-indeterminate')).toBe('true');
                expect(el.hasAttribute('aria-valuenow')).toBe(false);
              } else {
                expect(el.getAttribute('data-indeterminate')).toBe('false');
                expect(el.getAttribute('aria-valuenow')).toBe('30');
                expect(el.getAttribute('aria-valuemax')).toBe('60');
                if (variant === 'bar') {
                  expect(el.querySelector('.fw-loader__bar-fill').style.width).toBe('50%');
                }
              }

              ref.destroy();
            }
          }
        }
      }

      // Explicit ariaLabel overrides label for aria-label, while visual label stays updated
      const ariaRef = UI.createLoader('bar', {
        ariaLabel: 'Explicit SR label',
        label: 'Visible label',
        indeterminate: false,
        value: 20,
        max: 100,
        reference: false,
      });
      expect(ariaRef.getElement().getAttribute('aria-label')).toBe('Explicit SR label');
      ariaRef.setLabel('New visible');
      expect(ariaRef.getElement().getAttribute('aria-label')).toBe('Explicit SR label');
      ariaRef.setValue(80);
      expect(ariaRef.getElement().querySelector('.fw-loader__bar-fill').style.width).toBe('80%');
      ariaRef.setVariant('dots');
      expect(ariaRef.getElement().querySelectorAll('.fw-loader__dot').length).toBe(3);
      ariaRef.destroy();

      // Reduced motion CSS rule verification
      const loaderCss = readFrameworkFile('Components/Status/loader.css');
      expect(loaderCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
      expect(loaderCss).toMatch(/\.fw-loader__spinner\s*\{[^}]*animation:\s*none/s);

      // Invalid-prop guards
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createLoader('pulse')).toBeNull();
      expect(UI.createLoader('spinner', { size: 0 })).toBeNull();
      expect(UI.createLoader('spinner', { theme: 'sepia' })).toBeNull();
      expect(UI.createLoader('spinner', { max: -1 })).toBeNull();
      expect(errSpy).toHaveBeenCalledTimes(4);
    });
  });

  // =========================================================================
  // 8. Link, Image, List, Accordion, Video, Audio, Canvas, Progress, Meter Matrix
  // =========================================================================
  describe('8. Link, Image, List, Accordion, Video, Audio, Canvas, Progress, Meter Matrix', () => {
    it('tests Link variants, invalid nested-<a> guard, live setters, and destroy()', () => {
      for (const variant of ['default', 'raw', 'a', 'pill']) {
        const ref = UI.createLink(variant, {
          href: '/docs',
          target: '_blank',
          content: `Link-${variant}`,
          reference: false,
        });
        expect(ref.getElement().tagName).toBe('A');
        ref.setHref('/next').setTarget('_self').setRel('noopener').setDownload('f.txt').setDisabled(true);
        expect(ref.getHref()).toBe('/next');
        expect(ref.getTarget()).toBe('_self');
        expect(ref.getRel()).toBe('noopener');
        expect(ref.getDownload()).toBe('f.txt');
        expect(ref.isDisabled()).toBe(true);
        ref.destroy();
      }

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const nestedA = document.createElement('a');
      nestedA.href = '#bad';
      expect(UI.createLink('default', { href: '/ok', content: nestedA })).toBeNull();
      expect(errSpy).toHaveBeenCalled();
    });

    it('tests Image variants, invalid element guard, live setters, and destroy()', () => {
      for (const variant of ['default', 'raw', 'img', 'circle']) {
        const ref = UI.createImage(variant, {
          src: '/a.png',
          alt: 'Alt A',
          reference: false,
        });
        expect(ref.getImageElement().tagName).toBe('IMG');
        ref.setSrc('/b.png').setAlt('Alt B').setObjectFit('contain');
        expect(ref.getSrc()).toBe('/b.png');
        expect(ref.getAlt()).toBe('Alt B');
        expect(ref.getImageElement().style.objectFit).toBe('contain');
        ref.destroy();
      }

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createImage('default', { element: '#missing-img-el' })).toBeNull();
      expect(errSpy).toHaveBeenCalled();
    });

    it('tests List variants, invalid items guard, live setters, and destroy()', () => {
      for (const variant of ['default', 'unordered', 'ordered', 'rectangle']) {
        const ref = UI.createList(variant, {
          items: ['One', 'Two'],
          reference: false,
        });
        ref.appendItem('Three');
        expect(ref.getItemCount()).toBe(3);
        ref.setItems(['X', 'Y']);
        expect(ref.getItems()).toEqual(['X', 'Y']);
        ref.clear();
        expect(ref.getItemCount()).toBe(0);
        ref.destroy();
      }

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createList('default', { items: 'not-an-array' })).toBeNull();
      expect(errSpy).toHaveBeenCalled();
    });

    it('tests Accordion variants, open/close/toggle, disabled guard, and destroy()', () => {
      for (const variant of ['default', 'raw', 'details', 'rectangle']) {
        const ref = UI.createAccordion(variant, {
          summary: 'Question',
          content: 'Answer',
          reference: false,
        });
        expect(ref.isOpen()).toBe(false);
        ref.open();
        expect(ref.isOpen()).toBe(true);
        ref.close();
        expect(ref.isOpen()).toBe(false);
        ref.toggle();
        expect(ref.isOpen()).toBe(true);
        ref.setSummary('New Q');
        expect(ref.getSummary()).toBe('New Q');
        ref.setDisabled(true);
        ref.close();
        ref.open();
        expect(ref.isOpen()).toBe(false);
        ref.destroy();
      }

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createAccordion('default', { element: '#missing-acc' })).toBeNull();
      expect(errSpy).toHaveBeenCalled();
    });

    it('tests Video & Audio variants, live setters (setSrc, setPoster, setMuted, setVolume), and destroy()', () => {
      for (const variant of ['default', 'raw', 'video', 'pill']) {
        const vRef = UI.createVideo(variant, { src: '/v1.mp4', poster: '/p1.jpg', reference: false });
        expect(vRef.getVideoElement().tagName).toBe('VIDEO');
        vRef.setSrc('/v2.mp4').setPoster('/p2.jpg').setMuted(true).setVolume(0.4);
        expect(vRef.getSrc()).toBe('/v2.mp4');
        expect(vRef.getVideoElement().getAttribute('poster')).toBe('/p2.jpg');
        expect(vRef.getVideoElement().muted).toBe(true);
        expect(vRef.getVideoElement().volume).toBe(0.4);
        vRef.destroy();
      }

      for (const variant of ['default', 'raw', 'audio', 'pill']) {
        const aRef = UI.createAudio(variant, { src: '/a1.mp3', reference: false });
        expect(aRef.getAudioElement().tagName).toBe('AUDIO');
        aRef.setSrc('/a2.mp3').setMuted(true).setVolume(0.25);
        expect(aRef.getSrc()).toBe('/a2.mp3');
        expect(aRef.getAudioElement().muted).toBe(true);
        expect(aRef.getAudioElement().volume).toBe(0.25);
        aRef.destroy();
      }

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createVideo('default', { element: '#missing-video' })).toBeNull();
      expect(UI.createAudio('default', { element: '#missing-audio' })).toBeNull();
      expect(errSpy).toHaveBeenCalledTimes(2);
    });

    it('tests Canvas variants, setSize, getContext/clear, and destroy()', () => {
      for (const variant of ['default', 'raw', 'canvas', 'circle']) {
        const cRef = UI.createCanvas(variant, { width: 100, height: 80, reference: false });
        const canvasEl = cRef.getCanvasElement();
        expect(canvasEl.tagName).toBe('CANVAS');
        expect(canvasEl.width).toBe(100);
        cRef.setSize(220, 140);
        expect(canvasEl.width).toBe(220);
        expect(canvasEl.height).toBe(140);
        const clearRect = vi.fn();
        canvasEl.getContext = vi.fn(() => ({ clearRect }));
        cRef.clear();
        expect(clearRect).toHaveBeenCalledWith(0, 0, 220, 140);
        cRef.destroy();
      }
    });

    it('tests Progress & Meter variants, invalid-number guards, live setters, and destroy()', () => {
      for (const variant of ['default', 'raw', 'progress', 'pill']) {
        const pRef = UI.createProgress(variant, { value: 25, max: 100, reference: false });
        expect(pRef.getProgressElement().tagName).toBe('PROGRESS');
        pRef.setMax(200).setValue(100);
        expect(pRef.getMax()).toBe(200);
        expect(pRef.getValue()).toBe(100);
        expect(pRef.getPercent()).toBe(50);
        // Invalid values ignored cleanly
        pRef.setMax(0).setValue(NaN);
        expect(pRef.getMax()).toBe(200);
        expect(pRef.getValue()).toBe(100);
        pRef.setValue(null);
        expect(pRef.getValue()).toBeNull();
        pRef.destroy();
      }

      for (const variant of ['default', 'raw', 'meter', 'rectangle']) {
        const mRef = UI.createMeter(variant, {
          min: 0,
          max: 100,
          low: 20,
          high: 80,
          optimum: 90,
          value: 50,
          reference: false,
        });
        expect(mRef.getMeterElement().tagName).toBe('METER');
        mRef.setMin(10).setMax(110).setValue(95);
        expect(mRef.getMin()).toBe(10);
        expect(mRef.getMax()).toBe(110);
        expect(mRef.getValue()).toBe(95);
        // Clamp & NaN guard
        mRef.setValue(999);
        expect(mRef.getValue()).toBe(110);
        mRef.setValue(NaN);
        expect(mRef.getValue()).toBe(110);
        mRef.destroy();
      }
    });
  });
});
