// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { UI } from '../UI.js';

const inputCss = fs.readFileSync(
  path.resolve(process.cwd(), '../Components/Input/input.css'),
  'utf8'
);
const formControlsCss = fs.readFileSync(
  path.resolve(process.cwd(), '../Components/FormControls/form-controls.css'),
  'utf8'
);

describe('Group 4 Forms & Controls Audit Regression Tests', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
  });

  it('keeps ShapedInput content and field interactive (pointer-events: auto) and defines focus/dark rules', () => {
    expect(inputCss).toMatch(/\.fw-input__content\s*\{[^}]*pointer-events:\s*auto/s);
    expect(inputCss).toMatch(/\.fw-input__field\s*\{[^}]*pointer-events:\s*auto/s);
    expect(inputCss).toMatch(/\.fw-input--focused/);
    expect(inputCss).toMatch(/color-scheme:\s*dark/);
  });

  it('clamps ShapedInput width to its parent container width', () => {
    const parent = document.createElement('div');
    parent.style.width = '200px';
    parent.getBoundingClientRect = () => ({
      width: 200,
      height: 100,
      top: 0,
      left: 0,
      right: 200,
      bottom: 100,
    });
    document.body.appendChild(parent);

    const ref = UI.createInput('hexagon', {
      dimensions: { width: 280, height: 48 },
      stroke: { colors: '#7c3aed', widths: 2 },
      reference: false,
    });
    parent.appendChild(ref.getElement());
    ref.setDimensions({ width: 280, height: 48 });

    const renderedW = parseFloat(ref.getElement().style.width);
    expect(renderedW).toBeLessThanOrEqual(200);
    ref.destroy();
  });

  it('insets ShapedTextarea resize handle inside shaped containers', () => {
    const pillRef = UI.createTextarea('pill', {
      dimensions: { width: 320, height: 120 },
      stroke: { colors: '#2563eb', widths: 2 },
      reference: false,
    });
    const handle = pillRef.getElement().querySelector('.fw-textarea__resize-handle');
    expect(parseFloat(handle.style.right)).toBeGreaterThanOrEqual(6);
    expect(parseFloat(handle.style.bottom)).toBeGreaterThanOrEqual(6);
    pillRef.destroy();

    const rectRef = UI.createTextarea('rectangle', {
      dimensions: { width: 320, height: 120 },
      stroke: { colors: '#64748b', widths: 2 },
      reference: false,
    });
    const rectHandle = rectRef.getElement().querySelector('.fw-textarea__resize-handle');
    expect(rectHandle.style.right).toBe('6px');
    expect(rectHandle.style.bottom).toBe('6px');
    rectRef.destroy();
  });

  it('enforces single-line ellipsis on Select and centered content on 1:1 Checkbox/Radio shapes', () => {
    expect(formControlsCss).toMatch(/\.fw-select__field\s*\{[^}]*white-space:\s*nowrap/s);
    expect(formControlsCss).toMatch(/\.fw-select__field\s*\{[^}]*text-overflow:\s*ellipsis/s);
    expect(formControlsCss).toMatch(/\.fw-checkbox__content,\s*\.fw-radio__content\s*\{[^}]*justify-content:\s*center/s);
    expect(formControlsCss).toMatch(/\.fw-checkbox--square\s+\.fw-checkbox__content/);
    expect(formControlsCss).toMatch(/\.fw-radio--circle\s+\.fw-radio__content/);
    expect(formControlsCss).toMatch(/color-scheme:\s*dark/);
    expect(formControlsCss).toMatch(/\.fw-textarea--focused/);
  });

  it('restores initial defaultChecked radio and defaultSelected option on Form.reset()', () => {
    const formRef = UI.createForm('default', {
      reference: false,
      children: [
        {
          component: 'radio',
          variant: 'rectangle',
          attributes: {
            name: 'plan',
            options: [
              { value: 'free', label: 'Free', checked: true },
              { value: 'pro', label: 'Pro' },
            ],
          },
        },
        {
          component: 'checkbox',
          variant: 'pill',
          attributes: {
            name: 'newsletter',
            value: 'yes',
            label: 'Subscribe',
            checked: false,
          },
        },
        {
          component: 'select',
          variant: 'rectangle',
          attributes: {
            name: 'role',
            options: [
              { value: 'dev', label: 'Dev', selected: true },
              { value: 'design', label: 'Design' },
            ],
          },
        },
      ],
    });

    expect(formRef.getValues()).toEqual({ plan: 'free', role: 'dev' });

    formRef.setValues({ plan: 'pro', newsletter: true, role: 'design' });
    expect(formRef.getValues()).toEqual({ plan: 'pro', newsletter: 'yes', role: 'design' });

    formRef.reset();
    expect(formRef.getValues()).toEqual({ plan: 'free', role: 'dev' });

    formRef.destroy();
  });
});
