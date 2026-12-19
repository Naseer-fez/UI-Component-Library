import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  applyTypographyStyles,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

const HTML_CHOICE_ATTRS = ['name', 'form'];
const HTML_CHOICE_BOOL_PROPS = ['disabled', 'required', 'autofocus', 'readOnly'];

/**
 * Normalizes a string or option object into a choice item descriptor.
 * @param {string|object} item
 * @returns {object|null}
 */
function normalizeChoiceItem(item) {
  if (typeof item === 'string' || typeof item === 'number') {
    const str = String(item);
    return { value: str, label: str, checked: false, disabled: false };
  }
  if (!item || typeof item !== 'object') return null;
  const value =
    item.value !== undefined
      ? String(item.value)
      : typeof item.label === 'string'
        ? item.label
        : '';
  return {
    value,
    label: item.label !== undefined ? item.label : value,
    checked: Boolean(item.checked),
    disabled: Boolean(item.disabled),
    indeterminate: Boolean(item.indeterminate),
  };
}

/**
 * Shared parent class for Checkbox and Radio supporting single-control mode
 * and dynamic option-group mode (`addOption`, `appendOption`, `deleteOption`, `popOption`),
 * full HTML attributes, framework Text/node labels, and interactive behaviour.
 */
class ChoiceControl extends BaseComponent {
  /**
   * @param {'checkbox'|'radio'} controlType
   * @param {object} [attributes={}]
   * @param {string} [baseClass]
   */
  constructor(controlType, attributes = {}, baseClass = `fw-${controlType}`) {
    super(attributes, baseClass, 'div');

    this._controlType = controlType;
    this._choiceError = null;
    this._isDisabled = Boolean(this.attributes.disabled);
    this._isFocused = false;
    this._isHovered = false;
    this._isClicking = false;
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._rippleTimers = new Set();
    this._childRefs = [];
    this._itemRecords = [];

    this._rawBehaviour =
      this.attributes.behaviour && typeof this.attributes.behaviour === 'object'
        ? { ...this.attributes.behaviour }
        : null;
    this._behaviour = { ...DEFAULT_BEHAVIOUR, hoverPull: false, clickPress: false };
    this._typography = {};
    this._dimensions = { width: 'auto', height: 'auto' };

    this._rippleHost = document.createElement('span');
    this._rippleHost.className = `${baseClass}__ripple-host`;
    this._rippleHost.setAttribute('aria-hidden', 'true');

    this._contentWrap = document.createElement('div');
    this._contentWrap.className = `${baseClass}__content`;

    this._groupLabelEl = document.createElement('span');
    this._groupLabelEl.className = `${baseClass}__group-label`;
    this._groupLabelEl.style.display = 'none';

    this._listEl = document.createElement('div');
    this._listEl.className = `${baseClass}__list`;
    if (controlType === 'radio') {
      this._listEl.setAttribute('role', 'radiogroup');
    } else {
      this._listEl.setAttribute('role', 'group');
    }

    this._contentWrap.appendChild(this._groupLabelEl);
    this._contentWrap.appendChild(this._listEl);
    this.element.appendChild(this._rippleHost);
    this.element.appendChild(this._contentWrap);

    this._groupName =
      typeof this.attributes.name === 'string' && this.attributes.name.trim()
        ? this.attributes.name.trim()
        : `fw-${controlType}-${Math.random().toString(36).slice(2, 9)}`;

    this._isGroupMode = Array.isArray(this.attributes.options);
    if (this._isGroupMode) {
      this._optionsData = this.attributes.options.map(normalizeChoiceItem).filter(Boolean);
    } else {
      this._optionsData = [
        {
          value: this.attributes.value !== undefined ? String(this.attributes.value) : 'on',
          label: this.attributes.label ?? '',
          checked: Boolean(this.attributes.checked ?? this.attributes.defaultChecked),
          disabled: Boolean(this.attributes.disabled),
          indeterminate: Boolean(this.attributes.indeterminate),
        },
      ];
    }

    this._syncControlState();
    this._renderItems();
    this._bindChoiceEvents();
    this.processBehaviour();
    this.processTypography();
    if (this.attributes.dimensions) {
      this.processDimensions(this.attributes.dimensions);
    }
  }

  _clearChildRefs() {
    for (const ref of this._childRefs) {
      ref?.destroy?.();
    }
    this._childRefs = [];
  }

  _renderLabelInto(container, spec) {
    if (spec === undefined || spec === null || spec === '') return;
    if (typeof spec === 'string' || typeof spec === 'number') {
      container.textContent = String(spec);
    } else if (typeof Node !== 'undefined' && spec instanceof Node) {
      container.appendChild(spec);
    } else if (typeof spec.getElement === 'function') {
      const el = spec.getElement();
      if (el) container.appendChild(el);
    } else if (typeof spec === 'object') {
      const variant = spec.variant || 'default';
      const childRef = this.createChild('text', variant, spec);
      if (childRef) {
        this._childRefs.push(childRef);
        const el = childRef.getElement?.();
        if (el) container.appendChild(el);
      }
    }
  }

  _syncControlState() {
    const dir = this.attributes.direction === 'row' ? 'row' : 'column';
    this._listEl.style.flexDirection = this._isGroupMode ? dir : 'row';

    if (this._isGroupMode && this.attributes.label) {
      this._groupLabelEl.innerHTML = '';
      this._groupLabelEl.style.display = '';
      this._renderLabelInto(this._groupLabelEl, this.attributes.label);
    } else {
      this._groupLabelEl.style.display = 'none';
    }

    if (this._isDisabled) {
      this._stateClasses.add(`${this._baseClass}--disabled`);
      this.element.setAttribute('aria-disabled', 'true');
    } else {
      this._stateClasses.delete(`${this._baseClass}--disabled`);
      this.element.removeAttribute('aria-disabled');
    }
    this._applyClasses();
  }

  _renderItems() {
    this._clearChildRefs();
    this._listEl.innerHTML = '';
    this._itemRecords = [];

    const selectedRadioIdx =
      this._controlType === 'radio'
        ? this._optionsData.findLastIndex((o) => o.checked)
        : -1;

    this._optionsData.forEach((item, idx) => {
      const itemLabel = document.createElement('label');
      itemLabel.className = `${this._baseClass}__item`;

      const input = document.createElement('input');
      input.type = this._controlType;
      input.className = `${this._baseClass}__input`;
      input.name = this._groupName;
      input.value = item.value;

      for (const attr of HTML_CHOICE_ATTRS) {
        if (attr === 'name') continue;
        const val = this.attributes[attr];
        if (val !== undefined && val !== null) {
          input.setAttribute(attr.toLowerCase(), String(val));
        }
      }
      for (const prop of HTML_CHOICE_BOOL_PROPS) {
        if (this.attributes[prop] !== undefined) {
          input[prop] = Boolean(this.attributes[prop]);
        }
      }
      if (this.attributes.tabIndex !== undefined) {
        input.tabIndex = Number(this.attributes.tabIndex);
      }
      if (typeof this.attributes.ariaLabel === 'string' && this.attributes.ariaLabel.trim() && !this._isGroupMode) {
        input.setAttribute('aria-label', this.attributes.ariaLabel.trim());
      }

      input.disabled = Boolean(this._isDisabled || item.disabled);
      if (this._controlType === 'radio') {
        input.checked = idx === selectedRadioIdx;
      } else {
        input.checked = Boolean(item.checked);
        input.indeterminate = Boolean(item.indeterminate);
      }

      const textSpan = document.createElement('span');
      textSpan.className = `${this._baseClass}__text`;
      this._renderLabelInto(textSpan, item.label);

      itemLabel.appendChild(input);
      itemLabel.appendChild(textSpan);
      this._listEl.appendChild(itemLabel);
      this._itemRecords.push({ input, labelEl: itemLabel, textSpan, item });
    });
  }

  _bindChoiceEvents() {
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
      if (this._isDisabled || this.attributes.readOnly) return;
      if (!this._isGroupMode && this._itemRecords[0]) {
        const target = e.target;
        if (!target.closest?.('label, input')) {
          this._itemRecords[0].input.click();
        }
      }
    });

    this._addManagedListener(this._listEl, 'change', (e) => {
      const target = e.target;
      if (!target || target.tagName !== 'INPUT') return;
      this._syncDataFromDom();
      invokeAction('change', 'change', e);
    });

    this._addManagedListener(this._listEl, 'focusin', (e) => {
      this._isFocused = true;
      this._stateClasses.add(`${this._baseClass}--focused`);
      this._applyClasses();
      this._onInteractionStateChange('focus');
      invokeAction('focus', 'focus', e);
    });

    this._addManagedListener(this._listEl, 'focusout', (e) => {
      this._isFocused = false;
      this._stateClasses.delete(`${this._baseClass}--focused`);
      this._applyClasses();
      this._onInteractionStateChange('default');
      invokeAction('blur', 'blur', e);
    });

    bindInteractiveBehaviour(this);
  }

  _syncDataFromDom() {
    for (const rec of this._itemRecords) {
      rec.item.checked = rec.input.checked;
      if (this._controlType === 'checkbox') {
        rec.item.indeterminate = rec.input.indeterminate;
      }
    }
  }

  _onInteractionStateChange(state) {
    this._isHovered = state === 'hover';
  }

  validateAndRender() {
    if (this._choiceError) return this._choiceError;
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
    this._syncControlState();
  }

  addOption(option, index) {
    const normalized = normalizeChoiceItem(option);
    if (!normalized) {
      return ErrorHandler.fail(
        `${this.constructor.name}.addOption`,
        'Option must be a string or option object.'
      );
    }
    this._isGroupMode = true;
    if (typeof index === 'number' && Number.isInteger(index) && index >= 0 && index <= this._optionsData.length) {
      this._optionsData.splice(index, 0, normalized);
    } else {
      this._optionsData.push(normalized);
    }
    this._syncControlState();
    this._renderItems();
    return this.getReference();
  }

  appendOption(option) {
    return this.addOption(option);
  }

  deleteOption(target) {
    if (typeof target === 'number') {
      if (target < 0 || target >= this._optionsData.length) return null;
      const [removed] = this._optionsData.splice(target, 1);
      this._renderItems();
      return removed;
    }
    if (typeof target === 'string') {
      const idx = this._optionsData.findIndex((o) => o.value === target);
      if (idx === -1) return null;
      const [removed] = this._optionsData.splice(idx, 1);
      this._renderItems();
      return removed;
    }
    return null;
  }

  popOption() {
    if (this._optionsData.length === 0) return null;
    const removed = this._optionsData.pop();
    this._renderItems();
    return removed;
  }

  clearOptions() {
    this._optionsData = [];
    this._renderItems();
  }

  getOptions() {
    return this._optionsData.map((o) => ({ ...o }));
  }

  setOptions(options) {
    if (!Array.isArray(options)) {
      return ErrorHandler.fail(`${this.constructor.name}.setOptions`, 'options must be an array.');
    }
    this._isGroupMode = true;
    this._optionsData = options.map(normalizeChoiceItem).filter(Boolean);
    this._syncControlState();
    this._renderItems();
    return null;
  }

  getChecked() {
    if (!this._isGroupMode && this._itemRecords[0]) {
      return this._itemRecords[0].input.checked;
    }
    return this._itemRecords.filter((r) => r.input.checked).map((r) => r.item.value);
  }

  setChecked(checked, targetValue) {
    if (targetValue !== undefined) {
      const targetStr = String(targetValue);
      for (const rec of this._itemRecords) {
        if (this._controlType === 'radio') {
          rec.input.checked = rec.item.value === targetStr ? Boolean(checked) : false;
        } else if (rec.item.value === targetStr) {
          rec.input.checked = Boolean(checked);
        }
      }
      this._syncDataFromDom();
      return;
    }
    if (!this._isGroupMode && this._itemRecords[0]) {
      this._itemRecords[0].input.checked = Boolean(checked);
      this._syncDataFromDom();
    }
  }

  getValue() {
    if (!this._isGroupMode && this._itemRecords[0]) {
      return this._itemRecords[0].input.checked;
    }
    if (this._controlType === 'radio') {
      const selected = this._itemRecords.find((r) => r.input.checked);
      return selected ? selected.item.value : null;
    }
    return this._itemRecords.filter((r) => r.input.checked).map((r) => r.item.value);
  }

  setValue(val) {
    if (!this._isGroupMode && typeof val === 'boolean') {
      this.setChecked(val);
      return;
    }
    if (this._controlType === 'radio') {
      const target = val === null || val === undefined ? '' : String(val);
      for (const rec of this._itemRecords) {
        rec.input.checked = rec.item.value === target;
      }
    } else {
      const set = new Set(Array.isArray(val) ? val.map(String) : [String(val)]);
      for (const rec of this._itemRecords) {
        rec.input.checked = set.has(rec.item.value);
      }
    }
    this._syncDataFromDom();
  }

  setDisabled(disabled) {
    this._isDisabled = Boolean(disabled);
    this.attributes.disabled = this._isDisabled;
    for (const rec of this._itemRecords) {
      rec.input.disabled = this._isDisabled || Boolean(rec.item.disabled);
    }
    this._syncControlState();
  }

  destroy() {
    this._clearChildRefs();
    if (this._clickHoldTimer) clearTimeout(this._clickHoldTimer);
    if (this._clickResetTimer) clearTimeout(this._clickResetTimer);
    for (const id of this._rippleTimers) clearTimeout(id);
    this._rippleTimers.clear();
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      getInputElements: () => this._itemRecords.map((r) => r.input),
      addOption: (option, index) => this.addOption(option, index),
      appendOption: (option) => this.appendOption(option),
      deleteOption: (target) => this.deleteOption(target),
      popOption: () => this.popOption(),
      clearOptions: () => this.clearOptions(),
      getOptions: () => this.getOptions(),
      setOptions: (options) => this.setOptions(options),
      getChecked: () => this.getChecked(),
      setChecked: (checked, targetValue) => this.setChecked(checked, targetValue),
      getValue: () => this.getValue(),
      setValue: (val) => this.setValue(val),
      setDisabled: (disabled) => this.setDisabled(disabled),
      focus: () => this._itemRecords[0]?.input?.focus?.(),
      blur: () => this._itemRecords[0]?.input?.blur?.(),
      checkValidity: () => this._itemRecords.every((r) => r.input.checkValidity?.() ?? true),
      reportValidity: () => this._itemRecords.every((r) => r.input.reportValidity?.() ?? true),
      setBehaviour: (behaviour) => this.processBehaviour(behaviour),
      setTypography: (typo) => this.processTypography(typo),
      setDimensions: (dims) => this.processDimensions(dims),
    };
  }
}

export { ChoiceControl };
