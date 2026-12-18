// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('Form Component & Standard HTML Form Compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('creates a raw <form> with all standard HTML form attributes and returns DOM element by default', () => {
    const formEl = UI.createForm('default', {
      action: '/submit-endpoint',
      method: 'post',
      enctype: 'multipart/form-data',
      target: '_blank',
      name: 'signupForm',
      acceptCharset: 'UTF-8',
      autocomplete: 'off',
      rel: 'noopener',
      noValidate: true,
    });

    expect(formEl).toBeInstanceOf(HTMLFormElement);
    expect(formEl.tagName).toBe('FORM');
    expect(formEl.getAttribute('action')).toBe('/submit-endpoint');
    expect(formEl.method).toBe('post');
    expect(formEl.enctype).toBe('multipart/form-data');
    expect(formEl.target).toBe('_blank');
    expect(formEl.name).toBe('signupForm');
    expect(formEl.acceptCharset).toBe('UTF-8');
    expect(formEl.getAttribute('autocomplete')).toBe('off');
    expect(formEl.getAttribute('rel')).toBe('noopener');
    expect(formEl.noValidate).toBe(true);
  });

  it('supports listener callbacks (onSubmit, onReset, onChange, onInput, onInvalid, on/off) and getValues/setValues', () => {
    const onSubmit = vi.fn();
    const onReset = vi.fn();
    const onChange = vi.fn();
    const onInput = vi.fn();
    const onInvalid = vi.fn();

    const formRef = UI.createForm('default', {
      reference: false,
      onSubmit,
      onReset,
      onChange,
      onInput,
      onInvalid,
      children: [
        { component: 'input', variant: 'rectangle', attributes: { name: 'username', value: 'alice', required: true } },
        { component: 'textarea', variant: 'rectangle', attributes: { name: 'bio', value: 'dev' } },
        {
          component: 'select',
          variant: 'rectangle',
          attributes: {
            name: 'role',
            options: [
              { value: 'admin', label: 'Admin' },
              { value: 'user', label: 'User', selected: true },
            ],
          },
        },
        {
          component: 'checkbox',
          variant: 'rectangle',
          attributes: {
            name: 'tags',
            options: [
              { value: 'js', label: 'JS', checked: true },
              { value: 'css', label: 'CSS' },
            ],
          },
        },
        {
          component: 'radio',
          variant: 'pill',
          attributes: {
            name: 'plan',
            options: [
              { value: 'free', label: 'Free' },
              { value: 'pro', label: 'Pro', checked: true },
            ],
          },
        },
      ],
    });

    const submitBtn = UI.createButton('rectangle', { type: 'submit', content: 'Save' });
    expect(submitBtn.type).toBe('submit');
    formRef.append(submitBtn);

    expect(formRef.getValues()).toEqual({
      username: 'alice',
      bio: 'dev',
      role: 'user',
      tags: 'js',
      plan: 'pro',
    });

    formRef.setValues({
      username: 'bob',
      bio: 'architect',
      role: 'admin',
      tags: ['js', 'css'],
      plan: 'free',
    });

    expect(formRef.getValues()).toEqual({
      username: 'bob',
      bio: 'architect',
      role: 'admin',
      tags: ['js', 'css'],
      plan: 'free',
    });

    // Dynamic on/off listener
    const customSpy = vi.fn();
    formRef.on('submit', customSpy);

    const submitEv = new Event('submit', { bubbles: true, cancelable: true });
    formRef.getFormElement().dispatchEvent(submitEv);
    expect(submitEv.defaultPrevented).toBe(true);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][1]).toEqual(formRef.getValues());
    expect(customSpy).toHaveBeenCalledTimes(1);

    formRef.off('submit', customSpy);
    formRef.getFormElement().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(customSpy).toHaveBeenCalledTimes(1);

    // Input & Change bubbling
    const inputEl = formRef.getFormElement().querySelector('input[name="username"]');
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);

    // Invalid (capture)
    inputEl.value = '';
    inputEl.dispatchEvent(new Event('invalid', { bubbles: false }));
    expect(onInvalid).toHaveBeenCalledTimes(1);

    // Reset
    formRef.reset();
    expect(onReset).toHaveBeenCalledTimes(1);

    // Remove field
    expect(formRef.getFields().length).toBe(6);
    formRef.removeField(submitBtn);
    expect(formRef.getFields().length).toBe(5);

    formRef.destroy();
  });

  it('allows framework components to work inside a standard native HTML <form>', () => {
    const nativeForm = document.createElement('form');
    document.body.appendChild(nativeForm);

    const nameInput = UI.createInput('rectangle', { name: 'email', value: 'user@example.com' });
    const bioArea = UI.createTextarea('rectangle', { name: 'notes', value: 'hello' });
    const countrySelect = UI.createSelect('rectangle', {
      name: 'country',
      options: [{ value: 'in', label: 'India', selected: true }],
    });
    const agreeCb = UI.createCheckbox('circle', { name: 'agree', value: 'yes', checked: true });
    const submitBtn = UI.createButton('rectangle', { type: 'submit', content: 'Submit' });

    nativeForm.appendChild(nameInput);
    nativeForm.appendChild(bioArea);
    nativeForm.appendChild(countrySelect);
    nativeForm.appendChild(agreeCb);
    nativeForm.appendChild(submitBtn);

    const fd = new FormData(nativeForm);
    expect(fd.get('email')).toBe('user@example.com');
    expect(fd.get('notes')).toBe('hello');
    expect(fd.get('country')).toBe('in');
    expect(fd.get('agree')).toBe('yes');
    expect(submitBtn.type).toBe('submit');
  });

  it('rejects invalid method via ErrorHandler', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(UI.createForm('default', { method: 'delete' })).toBeNull();
    expect(errSpy).toHaveBeenCalledTimes(1);
  });
});
