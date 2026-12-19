import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  applyTypographyStyles,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

const HTML_SELECT_ATTRS = ['name', 'autocomplete', 'form'];
const HTML_SELECT_BOOL_PROPS = ['disabled', 'multiple', 'required', 'autofocus'];

/**
 * Normalizes a string, option object, or optgroup descriptor into a consistent option/group object.
 * @param {string|object} item
 * @returns {object|null}
 */
function normalizeSelectEntry(item) {
  if (typeof item === 'string' || typeof item === 'number') {
    const str = String(item);
    return { value: str, label: str, disabled: false, selected: false };
  }
  if (!item || typeof item !== 'object') return null;
  if (Array.isArray(item.options)) {
    return {
      group: item.label ?? item.group ?? '',
      disabled: Boolean(item.disabled),
      options: item.options.map(normalizeSelectEntry).filter(Boolean),
    };
  }
  const value = item.value !== undefined ? String(item.value) : String(item.label ?? '');
  const label = item.label !== undefined ? String(item.label) : value;
  return {
    value,
    label,
    disabled: Boolean(item.disabled),
    selected: Boolean(item.selected),
    group: typeof item.group === 'string' ? item.group : undefined,
  };
}

/**
 * Parent Select class wrapping a native HTML <select> with all standard HTML
 * attributes, dynamic option management (add, append, delete, pop), and
 * framework behaviour, typography, dimensions, and label/Text child support.
 */
class Select extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-select']
   */
  constructor(attributes = {}, baseClass = 'fw-select') {
    super(attributes, baseClass, 'div');

    this._selectError = null;
    this._isDisabled = Boolean(this.attributes.disabled);
    this._isFocused = false;
    this._isHovered = false;
    this._isClicking = false;
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._rippleTimers = new Set();
    this._labelChild = null;
    this._optionsData = [];

    this._rawBehaviour =
      this.attributes.behaviour && typeof this.attributes.behaviour === 'object'
        ? { ...this.attributes.behaviour }
        : null;
    this._behaviour = { ...DEFAULT_BEHAVIOUR, hoverPull: false, clickPress: false };
    this._typography = {};
    this._dimensions = { width: 'auto', height: 'auto' };

    this._rippleHost = document.createElement('span');
    this._rippleHost.className = 'fw-select__ripple-host';
    this._rippleHost.setAttribute('aria-hidden', 'true');

    this._contentWrap = document.createElement('div');
    this._contentWrap.className = 'fw-select__content';

    this._labelEl = document.createElement('label');
    this._labelEl.className = 'fw-select__label';
    this._labelEl.style.display = 'none';

    this._selectEl = document.createElement('select');
    this._selectEl.className = 'fw-select__field';

    this._contentWrap.appendChild(this._labelEl);
    this._contentWrap.appendChild(this._selectEl);
    this.element.appendChild(this._rippleHost);
    this.element.appendChild(this._contentWrap);

    if (Array.isArray(this.attributes.options)) {
      this._optionsData = this.attributes.options.map(normalizeSelectEntry).filter(Boolean);
    }

    this._syncSelectAttributes();
    this._renderOptions();
    this._applyInitialValue();
    this._bindSelectActions();
    this.processBehaviour();
    this.processTypography();
    if (this.attributes.dimensions) {
      this.processDimensions(this.attributes.dimensions);
    }
  }

  _syncSelectAttributes() {
    const el = this._selectEl;
    if (!el) return;

    for (const attr of HTML_SELECT_ATTRS) {
      const val = this.attributes[attr];
      if (val !== undefined && val !== null) {
        if (attr in el) el[attr] = val;
        else el.setAttribute(attr.toLowerCase(), String(val));
      }
    }

    for (const prop of HTML_SELECT_BOOL_PROPS) {
      if (this.attributes[prop] !== undefined) {
        el[prop] = Boolean(this.attributes[prop]);
      }
    }

    if (this.attributes.size !== undefined) {
      el.size = Number(this.attributes.size);
    }
    if (this.attributes.tabIndex !== undefined) {
      el.tabIndex = Number(this.attributes.tabIndex);
    }
    if (typeof this.attributes.ariaLabel === 'string' && this.attributes.ariaLabel.trim()) {
      el.setAttribute('aria-label', this.attributes.ariaLabel.trim());
    }

    this._renderLabel(this.attributes.label);

    if (this._isDisabled) {
      this._stateClasses.add('fw-select--disabled');
      this.element.setAttribute('aria-disabled', 'true');
    } else {
      this._stateClasses.delete('fw-select--disabled');
      this.element.removeAttribute('aria-disabled');
    }
    this._applyClasses();
  }

  _renderLabel(labelSpec) {
    if (this._labelChild) {
      this._labelChild.destroy?.();
      this._labelChild = null;
    }
    this._labelEl.innerHTML = '';
    if (labelSpec === undefined || labelSpec === null || labelSpec === '') {
      this._labelEl.style.display = 'none';
      return;
    }
    this._labelEl.style.display = '';
    if (!this._selectEl.id) {
      this._selectEl.id = `fw-select-${Math.random().toString(36).slice(2, 9)}`;
    }
    this._labelEl.htmlFor = this._selectEl.id;

    if (typeof labelSpec === 'string' || typeof labelSpec === 'number') {
      this._labelEl.textContent = String(labelSpec);
    } else if (typeof Node !== 'undefined' && labelSpec instanceof Node) {
      this._labelEl.appendChild(labelSpec);
    } else if (typeof labelSpec.getElement === 'function') {
      const node = labelSpec.getElement();
      if (node) this._labelEl.appendChild(node);
    } else if (typeof labelSpec === 'object') {
      const variant = labelSpec.variant || 'default';
      const childRef = this.createChild('text', variant, labelSpec);
      if (childRef) {
        this._labelChild = childRef;
        const node = childRef.getElement?.();
        if (node) this._labelEl.appendChild(node);
      }
    }
  }

  _createOptionNode(opt) {
    const optionEl = document.createElement('option');
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    optionEl.disabled = Boolean(opt.disabled);
    if (opt.selected) optionEl.selected = true;
    return optionEl;
  }

  _renderOptions() {
    const el = this._selectEl;
    if (!el) return;
    el.innerHTML = '';

    if (typeof this.attributes.placeholder === 'string' && this.attributes.placeholder) {
      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = this.attributes.placeholder;
      ph.disabled = true;
      ph.hidden = true;
      if (this.attributes.value === undefined && this.attributes.defaultValue === undefined) {
        ph.selected = true;
      }
      el.appendChild(ph);
    }

    const groupMap = new Map();
    for (const entry of this._optionsData) {
      if (Array.isArray(entry.options)) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = entry.group || '';
        optgroup.disabled = Boolean(entry.disabled);
        for (const sub of entry.options) {
          optgroup.appendChild(this._createOptionNode(sub));
        }
        el.appendChild(optgroup);
      } else if (entry.group) {
        let optgroup = groupMap.get(entry.group);
        if (!optgroup) {
          optgroup = document.createElement('optgroup');
          optgroup.label = entry.group;
          groupMap.set(entry.group, optgroup);
          el.appendChild(optgroup);
        }
        optgroup.appendChild(this._createOptionNode(entry));
      } else {
        el.appendChild(this._createOptionNode(entry));
      }
    }
  }

  _applyInitialValue() {
    const initial =
      this.attributes.value !== undefined ? this.attributes.value : this.attributes.defaultValue;
    if (initial !== undefined && initial !== null) {
      this.setValue(initial);
    }
  }

  _bindSelectActions() {
    const actions =
      this.attributes.actions && typeof this.attributes.actions === 'object'
        ? this.attributes.actions
        : {};
    const events =
      this.attributes.events && typeof this.attributes.events === 'object'
        ? this.attributes.events
        : {};

    const invokeAction = (actionKey, eventKey, e) => {
      if (typeof actions[actionKey] === 'function') actions[actionKey](e, this.getReference());
      if (eventKey && typeof events[eventKey] === 'function' && e.currentTarget !== this.element) {
        events[eventKey](e);
      }
    };

    this._addManagedListener(this.element, 'click', (e) => {
      if (this._isDisabled) return;
      if (e.target !== this._selectEl) {
        this._selectEl?.focus?.();
      }
    });

    this._addManagedListener(this._selectEl, 'change', (e) => invokeAction('change', 'change', e));
    this._addManagedListener(this._selectEl, 'focus', (e) => {
      this._isFocused = true;
      this._stateClasses.add('fw-select--focused');
      this._applyClasses();
      this._onInteractionStateChange('focus');
      invokeAction('focus', 'focus', e);
    });
    this._addManagedListener(this._selectEl, 'blur', (e) => {
      this._isFocused = false;
      this._stateClasses.delete('fw-select--focused');
      this._applyClasses();
      this._onInteractionStateChange('default');
      invokeAction('blur', 'blur', e);
    });

    bindInteractiveBehaviour(this);
  }

  _onInteractionStateChange(state) {
    this._isHovered = state === 'hover';
  }

  validateAndRender() {
    if (this._selectError) return this._selectError;
    this.render();
    return null;
  }

  processBehaviour(override) {
    if (override !== undefined) {
      this._rawBehaviour =
        override && typeof override === 'object' ? { ...override } : null;
    }
    this._behaviour = { ...DEFAULT_BEHAVIOUR, hoverPull: false, clickPress: false };
    mergeBehaviour(this._behaviour, this._rawBehaviour);
  }

  processTypography(override) {
    const incoming = override !== undefined ? override : this.attributes.typography;
    if (!incoming || typeof incoming !== 'object') return;
    this._typography = { ...this._typography, ...incoming };
    applyTypographyStyles(this._contentWrap, this._typography);
  }

  processDimensions(override) {
    const incoming = override !== undefined ? override : this.attributes.dimensions;
    if (!incoming || typeof incoming !== 'object') return;
    if (incoming.width !== undefined) {
      this._dimensions.width = incoming.width;
      this.element.style.width =
        typeof incoming.width === 'number' ? `${incoming.width}px` : String(incoming.width);
    }
    if (incoming.height !== undefined) {
      this._dimensions.height = incoming.height;
      this.element.style.height =
        typeof incoming.height === 'number' ? `${incoming.height}px` : String(incoming.height);
    }
  }

  render() {
    this._syncSelectAttributes();
  }

  addOption(option, index) {
    const normalized = normalizeSelectEntry(option);
    if (!normalized) {
      return ErrorHandler.fail('Select.addOption', 'Option must be a string or option object.');
    }
    if (typeof index === 'number' && Number.isInteger(index) && index >= 0 && index <= this._optionsData.length) {
      this._optionsData.splice(index, 0, normalized);
    } else {
      this._optionsData.push(normalized);
    }
    this._renderOptions();
    return this.getReference();
  }

  appendOption(option) {
    return this.addOption(option);
  }

  deleteOption(target) {
    if (typeof target === 'number') {
      if (target < 0 || target >= this._optionsData.length) return null;
      const [removed] = this._optionsData.splice(target, 1);
      this._renderOptions();
      return removed;
    }
    if (typeof target === 'string') {
      const idx = this._optionsData.findIndex((o) => o.value === target);
      if (idx === -1) return null;
      const [removed] = this._optionsData.splice(idx, 1);
      this._renderOptions();
      return removed;
    }
    return null;
  }

  popOption() {
    if (this._optionsData.length === 0) return null;
    const removed = this._optionsData.pop();
    this._renderOptions();
    return removed;
  }

  clearOptions() {
    this._optionsData = [];
    this._renderOptions();
  }

  getOptions() {
    return this._optionsData.map((o) => ({ ...o }));
  }

  setOptions(options) {
    if (!Array.isArray(options)) {
      return ErrorHandler.fail('Select.setOptions', 'options must be an array.');
    }
    this._optionsData = options.map(normalizeSelectEntry).filter(Boolean);
    this._renderOptions();
    return null;
  }

  getValue() {
    if (this._selectEl.multiple) {
      return Array.from(this._selectEl.selectedOptions).map((opt) => opt.value);
    }
    return this._selectEl.value;
  }

  setValue(val) {
    if (this._selectEl.multiple && Array.isArray(val)) {
      const targetSet = new Set(val.map(String));
      for (const opt of this._selectEl.options) {
        opt.selected = targetSet.has(opt.value);
      }
      return;
    }
    this._selectEl.value = val === undefined || val === null ? '' : String(val);
  }

  getSelectedOptions() {
    return Array.from(this._selectEl.selectedOptions).map((opt) => ({
      value: opt.value,
      label: opt.textContent,
    }));
  }

  setDisabled(disabled) {
    this._isDisabled = Boolean(disabled);
    this.attributes.disabled = this._isDisabled;
    this._selectEl.disabled = this._isDisabled;
    this._syncSelectAttributes();
  }

  setMultiple(multiple) {
    this.attributes.multiple = Boolean(multiple);
    this._selectEl.multiple = Boolean(multiple);
  }

  setSize(size) {
    this.attributes.size = Number(size);
    this._selectEl.size = Number(size);
  }

  setRequired(required) {
    this.attributes.required = Boolean(required);
    this._selectEl.required = Boolean(required);
  }

  destroy() {
    if (this._labelChild) {
      this._labelChild.destroy?.();
      this._labelChild = null;
    }
    if (this._clickHoldTimer) clearTimeout(this._clickHoldTimer);
    if (this._clickResetTimer) clearTimeout(this._clickResetTimer);
    for (const id of this._rippleTimers) clearTimeout(id);
    this._rippleTimers.clear();
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      getSelectElement: () => this._selectEl,
      addOption: (option, index) => this.addOption(option, index),
      appendOption: (option) => this.appendOption(option),
      deleteOption: (target) => this.deleteOption(target),
      popOption: () => this.popOption(),
      clearOptions: () => this.clearOptions(),
      getOptions: () => this.getOptions(),
      setOptions: (options) => this.setOptions(options),
      getValue: () => this.getValue(),
      setValue: (val) => this.setValue(val),
      getSelectedOptions: () => this.getSelectedOptions(),
      setDisabled: (disabled) => this.setDisabled(disabled),
      setMultiple: (multiple) => this.setMultiple(multiple),
      setSize: (size) => this.setSize(size),
      setRequired: (required) => this.setRequired(required),
      focus: () => this._selectEl?.focus?.(),
      blur: () => this._selectEl?.blur?.(),
      checkValidity: () => this._selectEl?.checkValidity?.() ?? true,
      reportValidity: () => this._selectEl?.reportValidity?.() ?? true,
      setBehaviour: (behaviour) => this.processBehaviour(behaviour),
      setTypography: (typo) => this.processTypography(typo),
      setDimensions: (dims) => this.processDimensions(dims),
    };
  }
}

export { Select };
