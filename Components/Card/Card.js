import { BaseComponent, isShapeConfig } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  applyTypographyStyles,
  bindInteractiveBehaviour,
  isEventFromNestedInteractive,
} from '../Core/InteractiveBehaviour.js';

const VALID_LAYOUT_DIRECTIONS = new Set(['top-bottom', 'left-right', 'right-left', 'ballot']);
const SLOT_NAMES = ['top', 'left', 'center', 'right', 'bottom'];

/**
 * Checks whether an object describes a nested Card component config.
 * @param {unknown} item
 * @returns {boolean}
 */
function isNestedCardConfig(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  if (typeof Node !== 'undefined' && item instanceof Node) return false;
  if (typeof item.getElement === 'function') return false;
  if (String(item.component || '').trim().toLowerCase() === 'card') return true;
  if (item.slot !== undefined || item.slots !== undefined || item.layout !== undefined) return true;
  return false;
}

/**
 * Parent Card class representing a semantic <div> container with full Button interaction
 * & attribute parity, 5-point `slot` placement (`top`, `left`, `center`, `right`, `bottom`),
 * `layout` direction (`top-bottom`, `left-right`, `right-left`, `ballot`),
 * nested HTML / custom component support, and Card-in-Card behaviour cascading.
 */
class Card extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-card']
   */
  constructor(attributes = {}, baseClass = 'fw-card') {
    const safeAttrs = attributes && typeof attributes === 'object' ? { ...attributes } : {};
    const rawClick = safeAttrs.events?.click;
    if (typeof rawClick === 'function') {
      safeAttrs.events = {
        ...safeAttrs.events,
        click: (e) => {
          if (isEventFromNestedInteractive(e, this.element)) return;
          rawClick(e);
        },
      };
    }
    super(safeAttrs, baseClass, 'div');

    this._isClicking = false;
    this._isHovered = false;
    this._isPressed = Boolean(this.attributes.pressed);
    this._isToggle = Boolean(this.attributes.toggle);
    this._isLoading = Boolean(this.attributes.loading);
    this._activeZone = 'center';
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._rippleTimers = new Set();
    this._nestedBehaviourTimers = new Set();
    this._nestedSlots = [];
    this._slotEls = new Map();

    this._isInteractive =
      this.attributes.interactive === false
        ? false
        : Boolean(
            this.attributes.interactive === true ||
              this._isToggle ||
              this.attributes.pressed !== undefined ||
              typeof this.attributes.events?.click === 'function'
          );

    if (this._isLoading) this._stateClasses.add('fw-card--loading');
    if (this._isPressed) this._stateClasses.add('fw-card--selected');
    if (this._isInteractive) this._stateClasses.add('fw-card--interactive');

    this._rawBehaviour =
      this.attributes.behaviour && typeof this.attributes.behaviour === 'object'
        ? { ...this.attributes.behaviour }
        : null;
    this._behaviour = { ...DEFAULT_BEHAVIOUR, hoverPull: false, clickPress: false };
    this._typography = {};
    this._layout = { direction: 'top-bottom', gap: null };
    this._slotConfig = {};

    this._syncInteractiveRole();
    this._syncDisabledAttr();

    if (this._isToggle || this.attributes.pressed !== undefined) {
      this.element.setAttribute('aria-pressed', String(this._isPressed));
    }

    // Build shared inner slots
    this._rippleHost = document.createElement('span');
    this._rippleHost.className = 'fw-card__ripple-host';
    this._rippleHost.setAttribute('aria-hidden', 'true');

    this._contentWrap = document.createElement('div');
    this._contentWrap.className = 'fw-card__content';

    this._spinnerEl = document.createElement('span');
    this._spinnerEl.className = 'fw-card__spinner';
    this._spinnerEl.setAttribute('aria-hidden', 'true');
    this._spinnerEl.hidden = !this._isLoading;

    this._iconEl = document.createElement('span');
    this._iconEl.className = 'fw-card__icon';
    this._iconEl.setAttribute('aria-hidden', 'true');
    this._iconEl.hidden = true;

    this._labelEl = document.createElement('div');
    this._labelEl.className = 'fw-card__body';
    this._contentNode = this._labelEl;

    this._badgeEl = document.createElement('span');
    this._badgeEl.className = 'fw-card__badge';
    this._badgeEl.hidden = true;

    this._contentWrap.appendChild(this._spinnerEl);
    this._contentWrap.appendChild(this._iconEl);
    this._contentWrap.appendChild(this._labelEl);
    this._contentWrap.appendChild(this._badgeEl);

    this.element.appendChild(this._rippleHost);
    this.element.appendChild(this._contentWrap);

    this.processLayout(this.attributes.layout);
    this._applyContentConfig(this.attributes);
    this.processSlot(this.attributes.slot ?? this.attributes.slots);
    this._applyClasses();
    this.processTypography(this.attributes.typography);
    this.processBehaviour(this.attributes.behaviour);
    this._bindDefaultBehaviour();
  }

  _syncInteractiveRole() {
    if (this._isInteractive) {
      this.element.setAttribute('role', 'button');
      const isDisabled = Boolean(this.attributes.disabled) || this._isLoading;
      this.element.setAttribute('tabindex', isDisabled ? '-1' : '0');
    } else {
      this.element.removeAttribute('role');
      this.element.removeAttribute('tabindex');
    }
  }

  _syncDisabledAttr() {
    const isDisabled = Boolean(this.attributes.disabled) || this._isLoading;
    if (isDisabled) {
      this.element.setAttribute('aria-disabled', 'true');
      this._stateClasses.add('fw-card--disabled');
    } else {
      this.element.removeAttribute('aria-disabled');
      this._stateClasses.delete('fw-card--disabled');
    }
    if (this._isLoading) {
      this.element.setAttribute('aria-busy', 'true');
    } else {
      this.element.removeAttribute('aria-busy');
    }
    this._syncInteractiveRole();
  }

  /**
   * Processes Card layout (`direction`: `'top-bottom'|'left-right'|'right-left'|'ballot'`, `gap`).
   * @param {object} [override]
   */
  processLayout(override) {
    if (!override || typeof override !== 'object') return;
    if (typeof override.direction === 'string') {
      const dir = override.direction.trim().toLowerCase();
      if (VALID_LAYOUT_DIRECTIONS.has(dir)) {
        this._layout.direction = dir;
      }
    }
    if (override.gap !== undefined) {
      this._layout.gap = override.gap;
      this._contentWrap.style.gap =
        typeof override.gap === 'number' ? `${override.gap}px` : String(override.gap);
    }

    for (const dir of VALID_LAYOUT_DIRECTIONS) {
      this._stateClasses.delete(`fw-card--layout-${dir}`);
    }
    this._stateClasses.add(`fw-card--layout-${this._layout.direction}`);
    this._contentWrap.setAttribute('data-layout', this._layout.direction);
    this._applyClasses();
  }

  /**
   * Processes 5-point `slot` placement (`top`, `left`, `center`, `right`, `bottom`).
   * @param {object} [slotMap]
   */
  processSlot(slotMap) {
    if (!slotMap || typeof slotMap !== 'object') return;
    this._slotConfig = { ...this._slotConfig, ...slotMap };

    // Auto-enable ballot layout if slots are provided and direction wasn't explicitly set
    if (!this.attributes.layout?.direction && this._layout.direction === 'top-bottom') {
      const hasSideSlots =
        this._slotConfig.left !== undefined ||
        this._slotConfig.right !== undefined ||
        this._slotConfig.top !== undefined ||
        this._slotConfig.bottom !== undefined;
      if (hasSideSlots) {
        this.processLayout({ direction: 'ballot' });
      }
    }

    this._labelEl.hidden = true;
    for (const name of SLOT_NAMES) {
      const val = this._slotConfig[name];
      let slotEl = this._slotEls.get(name);
      if (val === undefined || val === null) {
        if (slotEl) slotEl.hidden = true;
        continue;
      }
      if (!slotEl) {
        slotEl = document.createElement('div');
        slotEl.className = `fw-card__slot fw-card__slot--${name}`;
        slotEl.setAttribute('data-slot', name);
        this._slotEls.set(name, slotEl);
        this._contentWrap.insertBefore(slotEl, this._badgeEl);
      }
      slotEl.hidden = false;
      slotEl.textContent = '';
      this._mountItemIntoContainer(val, slotEl);
    }
  }

  /**
   * Mounts a string, Node, Text, Shape, nested Card, or Array into a target container,
   * cascading parent `behaviour` to child shapes/cards unless overridden.
   * @param {unknown} value
   * @param {HTMLElement} container
   */
  _mountItemIntoContainer(value, container) {
    if (value === undefined || value === null) return;

    if (Array.isArray(value)) {
      for (const entry of value) {
        this._mountItemIntoContainer(entry, container);
      }
      return;
    }

    if (isNestedCardConfig(value)) {
      const childVariant = value.variant || value.shape?.type || value.shape || 'rectangle';
      const childAttrs = {
        ...value,
        behaviour: {
          ...(this._rawBehaviour || {}),
          ...(value.behaviour && typeof value.behaviour === 'object' ? value.behaviour : {}),
        },
      };
      delete childAttrs.component;
      delete childAttrs.variant;
      const childCard = this.createChild(
        'card',
        typeof childVariant === 'string' ? childVariant : 'rectangle',
        childAttrs
      );
      if (childCard) {
        this._ownedChildRefs.push(childCard);
        container.appendChild(childCard.getElement());
      } else {
        this._contentError = ErrorHandler.fail('Card', 'Invalid nested Card configuration.');
      }
      return;
    }

    if (isShapeConfig(value)) {
      const beforeCount = this._nestedShapeSlots.length;
      this._mountContentItem(value, container, null, {
        forbidButton: false,
        strictTextPrimitive: false,
        source: 'Card',
        pointerEventsNone: false,
      });
      const addedSlots = this._nestedShapeSlots.slice(beforeCount);
      for (const slot of addedSlots) {
        this._attachCascadedBehaviour(slot, value.behaviour);
      }
      return;
    }

    if (typeof Node !== 'undefined' && value instanceof Node) {
      container.appendChild(value);
      return;
    }

    if (typeof value === 'object' && typeof value.getElement === 'function') {
      this._ownedChildRefs.push(value);
      const childEl = value.getElement();
      if (childEl) container.appendChild(childEl);
      return;
    }

    if (typeof value === 'string' || typeof value === 'number') {
      const span = document.createElement('span');
      span.textContent = String(value);
      container.appendChild(span);
      return;
    }

    // Text config object
    if (value && typeof value === 'object') {
      const variant = typeof value.variant === 'string' ? value.variant : 'default';
      const childText = this.createChild('text', variant, value);
      if (childText) {
        this._ownedChildRefs.push(childText);
        const childEl = childText.getElement();
        if (childEl) container.appendChild(childEl);
      }
    }
  }

  /**
   * Cascades parent `behaviour` (or child-specific override) to a nested Shape slot.
   * @param {object} slot
   * @param {object|boolean|undefined} childBehaviour
   */
  _attachCascadedBehaviour(slot, childBehaviour) {
    if (!slot || !slot.element || childBehaviour === false) return;
    if (!this._rawBehaviour && !childBehaviour) return;

    const merged = { ...DEFAULT_BEHAVIOUR };
    if (this._rawBehaviour) mergeBehaviour(merged, this._rawBehaviour);
    if (childBehaviour && typeof childBehaviour === 'object') mergeBehaviour(merged, childBehaviour);

    const proxy = {
      element: slot.element,
      _behaviour: merged,
      _isClicking: false,
      _isHovered: false,
      _activeZone: 'center',
      _clickHoldTimer: null,
      _clickResetTimer: null,
      _rippleHost: null,
      _rippleTimers: this._nestedBehaviourTimers,
      _destroyed: false,
      _addManagedListener: (t, ev, fn, opts) => this._addManagedListener(t, ev, fn, opts),
      _onInteractionStateChange: (state) => {
        slot._shape?.render(slot._resolvedWidth || 100, slot._resolvedHeight || 60, {
          interactionState: state,
          isPressed: false,
          states: {},
        });
      },
      _onPointerMove: (nx, ny) => {
        slot._shape?.updateSpotlight(nx, ny);
      },
    };
    bindInteractiveBehaviour(proxy, { ignoreNestedInteractive: false });
  }

  _applyContentConfig(attrs = {}) {
    const contentObj =
      attrs.content && typeof attrs.content === 'object' && !Array.isArray(attrs.content)
        ? attrs.content
        : null;

    let content = attrs.content !== undefined ? attrs.content : attrs.text;
    if (contentObj && contentObj.text !== undefined && !isShapeConfig(contentObj) && !isNestedCardConfig(contentObj)) {
      content = contentObj.text;
    }

    if (content !== undefined) {
      this._setLabelContent(content);
    } else if (!attrs.slot && !attrs.slots) {
      this._labelEl.hidden = true;
    }

    const icon = contentObj?.icon ?? attrs.icon;
    const iconPosition = contentObj?.iconPosition ?? attrs.iconPosition ?? 'left';
    if (icon !== undefined && icon !== null && icon !== '') {
      this.setIcon(icon, iconPosition, false);
    }

    const badge = contentObj?.badge ?? attrs.badge;
    if (badge !== undefined && badge !== null && badge !== '') {
      this.setBadge(badge, false);
    }
  }

  _setLabelContent(content = '') {
    this._contentNode = this._labelEl;
    if (content === null || content === undefined || content === '') {
      this._labelEl.textContent = '';
      this._labelEl.hidden = true;
      return;
    }
    this._labelEl.hidden = false;
    this._labelEl.textContent = '';

    if (Array.isArray(content) || isNestedCardConfig(content)) {
      this._mountItemIntoContainer(content, this._labelEl);
      return;
    }

    this.processContent(content, {
      container: this._labelEl,
      forbidButton: false,
      strictTextPrimitive: false,
      source: 'Card',
      pointerEventsNone: false,
      onContentNode: (node) => {
        this._contentNode = node;
      },
      onFallback: (arg, reason) => {
        const err = ErrorHandler.fail('Card.setText', reason || 'Invalid text argument.');
        this._lastError = err;
        if (typeof console !== 'undefined' && typeof console.error === 'function') {
          console.error(err.message);
        }
        const fallback = arg === null || arg === undefined ? '' : String(arg);
        this._labelEl.textContent = fallback;
        this._labelEl.hidden = fallback.length === 0;
      },
    });
  }

  processTypography(override) {
    this._typography = applyTypographyStyles(this.element, this._typography, override);
  }

  processBehaviour(override) {
    if (override && typeof override === 'object') {
      this._rawBehaviour = { ...(this._rawBehaviour || {}), ...override };
    }
    mergeBehaviour(this._behaviour, override);
  }

  _onInteractionStateChange(_state, _event) {}
  _onPointerMove(_normX, _normY) {}

  _bindDefaultBehaviour() {
    bindInteractiveBehaviour(this, {
      ignoreNestedInteractive: true,
      keyboardActivate: true,
      rippleClass: 'fw-btn__ripple',
    });
  }

  validateAndRender() {
    if (this._contentError) return this._contentError;
    this.render();
    return null;
  }

  setText(text = '') {
    this._setLabelContent(text);
    if (typeof this.render === 'function') this.render();
  }

  setContent(content = '') {
    this.setText(content);
  }

  setLayout(layoutUpdate = {}) {
    this.processLayout(layoutUpdate);
    if (typeof this.render === 'function') this.render();
  }

  setSlot(slotUpdate = {}) {
    this.processSlot(slotUpdate);
    if (typeof this.render === 'function') this.render();
  }

  setIcon(icon, position = 'left', shouldRender = true) {
    this._iconEl.textContent = '';
    if (!icon) {
      this._iconEl.hidden = true;
    } else {
      this._iconEl.hidden = false;
      if (typeof Node !== 'undefined' && icon instanceof Node) {
        this._iconEl.appendChild(icon);
      } else {
        this._iconEl.textContent = String(icon);
      }
      this._iconEl.style.order = position === 'right' ? '2' : '0';
      this._labelEl.style.order = '1';
    }
    if (shouldRender && typeof this.render === 'function') this.render();
  }

  setBadge(badge, shouldRender = true) {
    if (badge === undefined || badge === null || badge === '') {
      this._badgeEl.textContent = '';
      this._badgeEl.hidden = true;
    } else {
      this._badgeEl.textContent = String(badge);
      this._badgeEl.hidden = false;
      this._badgeEl.style.order = '3';
    }
    if (shouldRender && typeof this.render === 'function') this.render();
  }

  setLoading(loading) {
    this._isLoading = Boolean(loading);
    if (this._isLoading) {
      this._stateClasses.add('fw-card--loading');
    } else {
      this._stateClasses.delete('fw-card--loading');
    }
    this._spinnerEl.hidden = !this._isLoading;
    this._syncDisabledAttr();
    this._applyClasses();
  }

  setDisabled(disabled) {
    this.attributes.disabled = Boolean(disabled);
    this._syncDisabledAttr();
    this._applyClasses();
  }

  setPressed(pressed) {
    this._isPressed = Boolean(pressed);
    if (this._isPressed) {
      this._stateClasses.add('fw-card--selected');
    } else {
      this._stateClasses.delete('fw-card--selected');
    }
    this.element.setAttribute('aria-pressed', String(this._isPressed));
    this._applyClasses();
    if (typeof this.render === 'function') this.render();
  }

  setBehaviour(behaviourUpdate) {
    this.processBehaviour(behaviourUpdate);
  }

  setTypography(typographyUpdate = {}) {
    this.processTypography(typographyUpdate);
    if (typeof this.render === 'function') this.render();
  }

  destroy() {
    if (this._destroyed) return;
    clearTimeout(this._clickHoldTimer);
    clearTimeout(this._clickResetTimer);
    for (const t of this._rippleTimers) clearTimeout(t);
    this._rippleTimers.clear();
    for (const t of this._nestedBehaviourTimers) clearTimeout(t);
    this._nestedBehaviourTimers.clear();
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      setText: (text = '') => this.setText(text),
      setContent: (content = '') => this.setContent(content),
      setIcon: (icon = null, pos = 'left') => this.setIcon(icon, pos),
      setBadge: (badge = null) => this.setBadge(badge),
      setLoading: (loading = false) => this.setLoading(loading),
      setDisabled: (disabled = false) => this.setDisabled(disabled),
      setPressed: (pressed = false) => this.setPressed(pressed),
      setBehaviour: (behaviour = {}) => this.setBehaviour(behaviour),
      setTypography: (typography = {}) => this.setTypography(typography),
      setLayout: (layout = {}) => this.setLayout(layout),
      setSlot: (slot = {}) => this.setSlot(slot),
      setSlots: (slots = {}) => this.setSlot(slots),
    };
  }
}

export { Card };
