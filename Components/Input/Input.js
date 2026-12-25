import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  applyTypographyStyles,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

const VALID_INPUT_TYPES = new Set([
  'text',
  'password',
  'email',
  'number',
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
  'search',
  'tel',
  'url',
  'color',
  'range',
  'file',
  'checkbox',
  'radio',
  'hidden',
  'button',
  'submit',
  'reset',
  'image',
  'textarea',
]);

const HTML_INPUT_ATTRS = [
  'name',
  'placeholder',
  'min',
  'max',
  'step',
  'minLength',
  'maxLength',
  'pattern',
  'autocomplete',
  'accept',
  'list',
  'inputMode',
  'form',
  'alt',
  'src',
  'capture',
  'dirname',
  'rows',
  'cols',
  'size',
];

const HTML_INPUT_BOOL_PROPS = [
  'disabled',
  'readOnly',
  'required',
  'autofocus',
  'multiple',
  'checked',
  'spellcheck',
];

/**
 * Parent Input class representing a shape-ready wrapper <div> around a native
 * <input> (or <textarea>) with full HTML input type/attribute support, optional
 * text box visibility toggle (`showInput: false`), and rich hover/keypress/focus actions.
 */
class Input extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-input']
   */
  constructor(attributes = {}, baseClass = 'fw-input') {
    super(attributes, baseClass, 'div');

    this._typeError = null;
    this._inputType = this._resolveInputType(this.attributes.type);
    this._showInput =
      this.attributes.showInput !== undefined
        ? Boolean(this.attributes.showInput)
        : this.attributes.inputVisible !== undefined
          ? Boolean(this.attributes.inputVisible)
          : true;

    this._isDisabled = Boolean(this.attributes.disabled);
    this._isReadOnly = Boolean(this.attributes.readOnly);
    this._isFocused = false;
    this._isHovered = false;
    this._isClicking = false;
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._rippleTimers = new Set();

    this._rawBehaviour =
      this.attributes.behaviour && typeof this.attributes.behaviour === 'object'
        ? { ...this.attributes.behaviour }
        : null;
    this._behaviour = { ...DEFAULT_BEHAVIOUR, hoverPull: false, clickPress: false };
    this._typography = {};
    this._dimensions = { width: 'auto', height: 'auto' };

    this._rippleHost = document.createElement('span');
    this._rippleHost.className = 'fw-input__ripple-host';
    this._rippleHost.setAttribute('aria-hidden', 'true');

    this._contentWrap = document.createElement('div');
    this._contentWrap.className = 'fw-input__content';

    this._labelEl = document.createElement('label');
    this._labelEl.className = 'fw-input__label';
    this._labelEl.style.display = 'none';

    this._prefixEl = document.createElement('span');
    this._prefixEl.className = 'fw-input__prefix';
    this._prefixEl.style.display = 'none';

    this._suffixEl = document.createElement('span');
    this._suffixEl.className = 'fw-input__suffix';
    this._suffixEl.style.display = 'none';

    this._fieldEl = this._createFieldElement(this._inputType);

    this._contentWrap.appendChild(this._labelEl);
    this._contentWrap.appendChild(this._prefixEl);
    this._contentWrap.appendChild(this._fieldEl);
    this._contentWrap.appendChild(this._suffixEl);

    this.element.appendChild(this._rippleHost);
    this.element.appendChild(this._contentWrap);

    this._syncInputAttributes();
    this._syncVisibilityState();
    this._bindInputActions();
    this.processBehaviour();
    this.processTypography();
    if (this.attributes.dimensions) {
      this.processDimensions(this.attributes.dimensions);
    }
  }

  _resolveInputType(rawType) {
    if (rawType === undefined || rawType === null) return 'text';
    if (typeof rawType !== 'string' || !rawType.trim()) {
      this._typeError = ErrorHandler.fail('Input', 'type must be a non-empty string.');
      return 'text';
    }
    const clean = rawType.trim().toLowerCase();
    if (!VALID_INPUT_TYPES.has(clean)) {
      this._typeError = ErrorHandler.fail('Input', `Unsupported input type "${rawType}".`);
      return 'text';
    }
    return clean;
  }

  _createFieldElement(type) {
    const tag = type === 'textarea' ? 'textarea' : 'input';
    const el = document.createElement(tag);
    el.className = 'fw-input__field';
    if (tag === 'input') {
      el.type = type;
    }
    return el;
  }

  _syncInputAttributes() {
    const field = this._fieldEl;
    if (!field) return;

    if (this._inputType !== 'textarea') {
      field.type = this._inputType;
    }

    for (const attr of HTML_INPUT_ATTRS) {
      const val = this.attributes[attr];
      if (val !== undefined && val !== null) {
        if (attr in field) {
          field[attr] = val;
        } else {
          field.setAttribute(attr.toLowerCase(), String(val));
        }
      }
    }

    for (const prop of HTML_INPUT_BOOL_PROPS) {
      if (this.attributes[prop] !== undefined) {
        field[prop] = Boolean(this.attributes[prop]);
      }
    }

    if (this.attributes.tabIndex !== undefined) {
      field.tabIndex = Number(this.attributes.tabIndex);
    }

    if (this.attributes.value !== undefined && this.attributes.value !== null) {
      field.defaultValue = String(this.attributes.value);
      field.value = String(this.attributes.value);
    } else if (this.attributes.defaultValue !== undefined && this.attributes.defaultValue !== null) {
      field.defaultValue = String(this.attributes.defaultValue);
      field.value = String(this.attributes.defaultValue);
    }

    if (typeof this.attributes.ariaLabel === 'string' && this.attributes.ariaLabel.trim()) {
      field.setAttribute('aria-label', this.attributes.ariaLabel.trim());
    }

    if (typeof this.attributes.label === 'string' && this.attributes.label.trim()) {
      this._labelEl.textContent = this.attributes.label.trim();
      this._labelEl.style.display = '';
      if (!field.id) {
        field.id = `fw-input-${Math.random().toString(36).slice(2, 9)}`;
      }
      this._labelEl.htmlFor = field.id;
    } else {
      this._labelEl.style.display = 'none';
    }

    this._renderSlot(this._prefixEl, this.attributes.prefix);
    this._renderSlot(this._suffixEl, this.attributes.suffix);

    if (this._isDisabled) {
      this._stateClasses.add('fw-input--disabled');
      this.element.setAttribute('aria-disabled', 'true');
    } else {
      this._stateClasses.delete('fw-input--disabled');
      this.element.removeAttribute('aria-disabled');
    }
    this._applyClasses();
  }

  _renderSlot(slotEl, spec) {
    if (!slotEl) return;
    slotEl.innerHTML = '';
    if (spec === undefined || spec === null || spec === '') {
      slotEl.style.display = 'none';
      return;
    }
    slotEl.style.display = '';
    if (typeof spec === 'string' || typeof spec === 'number') {
      slotEl.textContent = String(spec);
    } else if (typeof Node !== 'undefined' && spec instanceof Node) {
      slotEl.appendChild(spec);
    } else if (typeof spec.getElement === 'function') {
      const el = spec.getElement();
      if (el) slotEl.appendChild(el);
    }
  }

  _syncVisibilityState() {
    if (!this._fieldEl) return;
    if (this._showInput) {
      this._stateClasses.delete('fw-input--no-box');
      this._fieldEl.style.display = '';
      this._fieldEl.removeAttribute('aria-hidden');
      if (!this.element.hasAttribute('tabindex')) {
        // Wrapper doesn't need tabindex when inner input is focusable
      } else if (this.attributes.tabIndex === undefined) {
        this.element.removeAttribute('tabindex');
      }
    } else {
      this._stateClasses.add('fw-input--no-box');
      this._fieldEl.style.display = 'none';
      this._fieldEl.setAttribute('aria-hidden', 'true');
      if (!this.element.hasAttribute('tabindex')) {
        this.element.setAttribute('tabindex', '0');
      }
    }
    this._applyClasses();
  }

  _bindInputActions() {
    const actions = this.attributes.actions && typeof this.attributes.actions === 'object'
      ? this.attributes.actions
      : {};
    const events = this.attributes.events && typeof this.attributes.events === 'object'
      ? this.attributes.events
      : {};

    this._addManagedListener(this.element, 'click', (e) => {
      if (this._isDisabled) return;
      if (this._showInput && e.target === this.element) {
        this._fieldEl?.focus?.();
      }
    });

    const invokeAction = (actionKey, eventKey, e) => {
      if (typeof actions[actionKey] === 'function') actions[actionKey](e, this.getReference());
      if (eventKey && typeof events[eventKey] === 'function' && e.currentTarget !== this.element) {
        events[eventKey](e);
      }
    };

    this._addManagedListener(this._fieldEl, 'input', (e) => invokeAction('input', 'input', e));
    this._addManagedListener(this._fieldEl, 'change', (e) => invokeAction('change', 'change', e));
    this._addManagedListener(this._fieldEl, 'focus', (e) => {
      this._isFocused = true;
      this._stateClasses.add('fw-input--focused');
      this._applyClasses();
      this._onInteractionStateChange('focus');
      invokeAction('focus', 'focus', e);
    });
    this._addManagedListener(this._fieldEl, 'blur', (e) => {
      this._isFocused = false;
      this._stateClasses.delete('fw-input--focused');
      this._applyClasses();
      this._onInteractionStateChange('default');
      invokeAction('blur', 'blur', e);
    });

    const handleKey = (kind, e) => {
      invokeAction(kind, null, e);
      if (kind === 'keyDown' && e.key === 'Enter') {
        if (typeof actions.enter === 'function') actions.enter(e, this.getReference());
        if (typeof events.enter === 'function') events.enter(e);
      }
    };

    this._addManagedListener(this.element, 'keydown', (e) => handleKey('keyDown', e));
    this._addManagedListener(this.element, 'keyup', (e) => handleKey('keyUp', e));
    this._addManagedListener(this.element, 'keypress', (e) => handleKey('keyPress', e));

    this._addManagedListener(this.element, 'mouseenter', (e) => {
      if (typeof actions.hover === 'function') actions.hover(e, this.getReference());
    });

    bindInteractiveBehaviour(this);
  }

  _onInteractionStateChange(state) {
    this._isHovered = state === 'hover';
  }

  validateAndRender() {
    if (this._typeError) return this._typeError;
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
    this._syncInputAttributes();
    this._syncVisibilityState();
  }

  getValue() {
    if (this._inputType === 'checkbox' || this._inputType === 'radio') {
      return this._fieldEl.checked;
    }
    return this._fieldEl.value;
  }

  setValue(val) {
    if (this._inputType === 'checkbox' || this._inputType === 'radio') {
      this._fieldEl.checked = Boolean(val);
    } else {
      this._fieldEl.value = val === undefined || val === null ? '' : String(val);
    }
  }

  setType(nextType) {
    const resolved = this._resolveInputType(nextType);
    if (this._typeError) {
      this._typeError = null;
      return false;
    }
    if (resolved === this._inputType) return true;
    const prevVal = this.getValue();
    this._inputType = resolved;
    if (
      (resolved === 'textarea' && this._fieldEl.tagName !== 'TEXTAREA') ||
      (resolved !== 'textarea' && this._fieldEl.tagName === 'TEXTAREA')
    ) {
      const nextField = this._createFieldElement(resolved);
      this._contentWrap.replaceChild(nextField, this._fieldEl);
      this._fieldEl = nextField;
      this._bindInputActions();
    } else {
      this._fieldEl.type = resolved;
    }
    this._syncInputAttributes();
    if (typeof prevVal === 'string') this._fieldEl.value = prevVal;
    return true;
  }

  setShowInput(visible) {
    this._showInput = Boolean(visible);
    this._syncVisibilityState();
  }

  setDisabled(disabled) {
    this._isDisabled = Boolean(disabled);
    this.attributes.disabled = this._isDisabled;
    this._fieldEl.disabled = this._isDisabled;
    this._syncInputAttributes();
  }

  setReadOnly(readOnly) {
    this._isReadOnly = Boolean(readOnly);
    this.attributes.readOnly = this._isReadOnly;
    this._fieldEl.readOnly = this._isReadOnly;
  }

  setPlaceholder(text) {
    this.attributes.placeholder = text;
    this._fieldEl.placeholder = text === undefined || text === null ? '' : String(text);
  }

  destroy() {
    if (this._clickHoldTimer) clearTimeout(this._clickHoldTimer);
    if (this._clickResetTimer) clearTimeout(this._clickResetTimer);
    for (const id of this._rippleTimers) clearTimeout(id);
    this._rippleTimers.clear();
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      getInputElement: () => this._fieldEl,
      getValue: () => this.getValue(),
      setValue: (val) => this.setValue(val),
      getType: () => this._inputType,
      setType: (type) => this.setType(type),
      getShowInput: () => this._showInput,
      setShowInput: (visible) => this.setShowInput(visible),
      setDisabled: (disabled) => this.setDisabled(disabled),
      setReadOnly: (readOnly) => this.setReadOnly(readOnly),
      setPlaceholder: (text) => this.setPlaceholder(text),
      focus: () => this._fieldEl?.focus?.(),
      blur: () => this._fieldEl?.blur?.(),
      select: () => this._fieldEl?.select?.(),
      clear: () => this.setValue(''),
      checkValidity: () => this._fieldEl?.checkValidity?.() ?? true,
      reportValidity: () => this._fieldEl?.reportValidity?.() ?? true,
      setBehaviour: (behaviour) => this.processBehaviour(behaviour),
      setTypography: (typo) => this.processTypography(typo),
      setDimensions: (dims) => this.processDimensions(dims),
    };
  }
}

export { Input, VALID_INPUT_TYPES };
