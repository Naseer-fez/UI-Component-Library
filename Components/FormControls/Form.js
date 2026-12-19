import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';

const HTML_FORM_ATTRS = [
  'action',
  'method',
  'enctype',
  'target',
  'name',
  'acceptCharset',
  'autocomplete',
  'rel',
];

const VALID_METHODS = new Set(['get', 'post', 'dialog']);

/**
 * Simple Form parent class wrapping a native HTML <form> with all standard
 * HTML <form> attributes, enhanced listener support (onSubmit, onReset,
 * onChange, onInput, onInvalid, plus dynamic on()/off()), FormData/value
 * helpers, and child component composition.
 */
class Form extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-form']
   */
  constructor(attributes = {}, baseClass = 'fw-form') {
    super(attributes, baseClass, 'form');

    this._formError = null;
    this._preventDefault = this.attributes.preventDefault !== false;
    this._ownedChildRefs = [];
    this._fields = [];
    this._customListeners = [];

    this._validateFormAttributes();
    this._syncFormAttributes();
    this._mountInitialChildren();
    this._bindFormListeners();
  }

  _validateFormAttributes() {
    if (this.attributes.method !== undefined) {
      const m = String(this.attributes.method).trim().toLowerCase();
      if (!VALID_METHODS.has(m)) {
        this._formError = ErrorHandler.fail(
          'Form',
          `method must be one of: ${Array.from(VALID_METHODS).join(', ')}.`
        );
      }
    }
  }

  _syncFormAttributes() {
    const el = this.element;
    for (const attr of HTML_FORM_ATTRS) {
      const val = this.attributes[attr];
      if (val !== undefined && val !== null) {
        if (attr === 'method') {
          el.method = String(val).trim().toLowerCase();
        } else if (attr in el) {
          el[attr] = String(val);
        } else {
          el.setAttribute(attr === 'acceptCharset' ? 'accept-charset' : attr.toLowerCase(), String(val));
        }
      }
    }

    if (this.attributes.noValidate !== undefined) {
      el.noValidate = Boolean(this.attributes.noValidate);
    }
    if (this.attributes.tabIndex !== undefined) {
      el.tabIndex = Number(this.attributes.tabIndex);
    }
  }

  _mountInitialChildren() {
    const initial = Array.isArray(this.attributes.children)
      ? this.attributes.children
      : Array.isArray(this.attributes.fields)
        ? this.attributes.fields
        : [];
    for (const item of initial) {
      this.append(item);
    }
  }

  _bindFormListeners() {
    const actions =
      this.attributes.actions && typeof this.attributes.actions === 'object'
        ? this.attributes.actions
        : {};

    const dispatch = (propKey, actionKey, event) => {
      const values = this.getValues();
      const ref = this.getReference();
      if (typeof this.attributes[propKey] === 'function') {
        this.attributes[propKey](event, values, ref);
      }
      if (typeof actions[actionKey] === 'function') {
        actions[actionKey](event, values, ref);
      }
    };

    this._addManagedListener(this.element, 'submit', (e) => {
      if (this._preventDefault) e.preventDefault();
      dispatch('onSubmit', 'submit', e);
    });

    this._addManagedListener(this.element, 'reset', (e) => {
      dispatch('onReset', 'reset', e);
    });

    this._addManagedListener(this.element, 'change', (e) => {
      dispatch('onChange', 'change', e);
    });

    this._addManagedListener(this.element, 'input', (e) => {
      dispatch('onInput', 'input', e);
    });

    // 'invalid' does not bubble, so listen in capture phase
    this._addManagedListener(
      this.element,
      'invalid',
      (e) => {
        dispatch('onInvalid', 'invalid', e);
      },
      true
    );
  }

  validateAndRender() {
    if (this._formError) return this._formError;
    this.render();
    return null;
  }

  render() {
    this._syncFormAttributes();
  }

  /**
   * Appends a DOM Node, ComponentReference, or declarative config
   * ({ component, variant, attributes }) to the form.
   */
  append(child) {
    if (!child) return null;
    if (typeof Node !== 'undefined' && child instanceof Node) {
      this.element.appendChild(child);
      this._fields.push(child);
      return child;
    }
    if (typeof child === 'object' && typeof child.getElement === 'function') {
      const node = child.getElement();
      if (node) this.element.appendChild(node);
      this._fields.push(child);
      return child;
    }
    if (typeof child === 'object' && typeof child.component === 'string') {
      const ref = this.createChild(
        child.component,
        child.variant || '',
        child.attributes || {}
      );
      if (ref) {
        this._ownedChildRefs.push(ref);
        const node = ref.getElement?.();
        if (node) this.element.appendChild(node);
        this._fields.push(ref);
      }
      return ref;
    }
    return ErrorHandler.fail(
      'Form.append',
      'Child must be a DOM Node, ComponentReference, or { component, variant, attributes } config.'
    );
  }

  addField(child) {
    return this.append(child);
  }

  removeField(target) {
    let idx = -1;
    if (typeof target === 'number') {
      idx = target >= 0 && target < this._fields.length ? target : -1;
    } else {
      idx = this._fields.indexOf(target);
    }
    if (idx === -1) return null;

    const [removed] = this._fields.splice(idx, 1);
    const node =
      typeof removed?.getElement === 'function' ? removed.getElement() : removed;
    if (node && node.parentNode === this.element) {
      this.element.removeChild(node);
    }
    return removed;
  }

  getFields() {
    return [...this._fields];
  }

  on(eventName, handler, options) {
    if (typeof eventName !== 'string' || typeof handler !== 'function') return false;
    const opts = options !== undefined ? options : eventName === 'invalid' ? true : undefined;
    const wrapped = (e) => handler(e, this.getValues(), this.getReference());
    this.element.addEventListener(eventName, wrapped, opts);
    this._customListeners.push({ eventName, handler, wrapped, opts });
    return true;
  }

  off(eventName, handler) {
    for (let i = this._customListeners.length - 1; i >= 0; i--) {
      const entry = this._customListeners[i];
      if (entry.eventName === eventName && entry.handler === handler) {
        this.element.removeEventListener(entry.eventName, entry.wrapped, entry.opts);
        this._customListeners.splice(i, 1);
      }
    }
  }

  getFormData() {
    return new FormData(this.element);
  }

  getValues() {
    const fd = this.getFormData();
    const values = {};
    for (const [key, val] of fd.entries()) {
      if (Object.prototype.hasOwnProperty.call(values, key)) {
        if (Array.isArray(values[key])) values[key].push(val);
        else values[key] = [values[key], val];
      } else {
        values[key] = val;
      }
    }
    return values;
  }

  setValues(values = {}) {
    if (!values || typeof values !== 'object') return;
    const controls = this.element.querySelectorAll('input[name], select[name], textarea[name]');
    for (const ctrl of controls) {
      const name = ctrl.name;
      if (!Object.prototype.hasOwnProperty.call(values, name)) continue;
      const val = values[name];

      if (ctrl.tagName === 'SELECT' && ctrl.multiple && Array.isArray(val)) {
        const set = new Set(val.map(String));
        for (const opt of ctrl.options) opt.selected = set.has(opt.value);
      } else if (ctrl.type === 'checkbox') {
        if (Array.isArray(val)) {
          ctrl.checked = val.map(String).includes(ctrl.value);
        } else if (typeof val === 'boolean') {
          ctrl.checked = val;
        } else {
          ctrl.checked = ctrl.value === String(val);
        }
      } else if (ctrl.type === 'radio') {
        ctrl.checked = ctrl.value === String(val);
      } else {
        ctrl.value = val === undefined || val === null ? '' : String(val);
      }
    }
  }

  submit() {
    this.element.submit();
  }

  requestSubmit(submitter) {
    if (typeof this.element.requestSubmit === 'function') {
      this.element.requestSubmit(submitter);
    } else {
      this.element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    }
  }

  reset() {
    this.element.reset();
  }

  checkValidity() {
    return this.element.checkValidity?.() ?? true;
  }

  reportValidity() {
    return this.element.reportValidity?.() ?? true;
  }

  destroy() {
    for (const ref of this._ownedChildRefs) {
      ref?.destroy?.();
    }
    this._ownedChildRefs = [];
    for (const { eventName, wrapped, opts } of this._customListeners) {
      this.element.removeEventListener(eventName, wrapped, opts);
    }
    this._customListeners = [];
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      getFormElement: () => this.element,
      append: (child) => this.append(child),
      addField: (child) => this.addField(child),
      removeField: (target) => this.removeField(target),
      getFields: () => this.getFields(),
      on: (eventName, handler, opts) => this.on(eventName, handler, opts),
      off: (eventName, handler) => this.off(eventName, handler),
      getFormData: () => this.getFormData(),
      getValues: () => this.getValues(),
      setValues: (values) => this.setValues(values),
      submit: () => this.submit(),
      requestSubmit: (submitter) => this.requestSubmit(submitter),
      reset: () => this.reset(),
      checkValidity: () => this.checkValidity(),
      reportValidity: () => this.reportValidity(),
    };
  }
}

export { Form };
