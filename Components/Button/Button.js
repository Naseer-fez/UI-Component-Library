import { BaseComponent, isShapeConfig } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';

/**
 * Parent Button class representing the raw, unstyled HTML <button> element
 * with default behaviour (hover pull, click press, 3D tilt, ripple, reduced-motion),
 * loading/pressed/disabled states, icon/badge slots, typography, and cleanup lifecycle.
 */
class Button extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-btn']
   */
  constructor(attributes = {}, baseClass = 'fw-btn') {
    super(attributes, baseClass, 'button');

    // Motion & state tracking
    this._isClicking = false;
    this._isHovered = false;
    this._isPressed = Boolean(this.attributes.pressed);
    this._isToggle = Boolean(this.attributes.toggle);
    this._isLoading = Boolean(this.attributes.loading);
    this._activeZone = 'center';
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._rippleTimers = new Set();

    if (this._isLoading) this._stateClasses.add('fw-btn--loading');
    if (this._isPressed) this._stateClasses.add('fw-btn--selected');

    this._behaviour = {
      hoverPull: true,
      clickPress: true,
      maxShiftX: 30,
      maxShiftY: 21,
      hoverScale: 1.045,
      hoverDuration: 220,
      hoverResetDuration: 240,
      pressY: 19,
      pressScale: 0.84,
      pressDuration: 75,
      pressHold: 120,
      pressResetDuration: 150,
      tilt3d: false,
      tiltMaxDeg: 8,
      tiltPerspective: 600,
      ripple: false,
      rippleColor: 'rgba(255, 255, 255, 0.35)',
      rippleDuration: 480,
      reducedMotion: 'auto',
    };

    this._typography = {};

    this.element.type = 'button';
    this._syncDisabledAttr();

    if (this._isToggle || this.attributes.pressed !== undefined) {
      this.element.setAttribute('aria-pressed', String(this._isPressed));
    }

    // Build shared inner slots
    this._rippleHost = document.createElement('span');
    this._rippleHost.className = 'fw-btn__ripple-host';
    this._rippleHost.setAttribute('aria-hidden', 'true');

    this._contentWrap = document.createElement('span');
    this._contentWrap.className = 'fw-btn__content';

    this._spinnerEl = document.createElement('span');
    this._spinnerEl.className = 'fw-btn__spinner';
    this._spinnerEl.setAttribute('aria-hidden', 'true');
    this._spinnerEl.hidden = !this._isLoading;

    this._iconEl = document.createElement('span');
    this._iconEl.className = 'fw-btn__icon';
    this._iconEl.setAttribute('aria-hidden', 'true');
    this._iconEl.hidden = true;

    this._labelEl = document.createElement('span');
    this._labelEl.className = 'fw-btn__label';
    this._contentNode = this._labelEl;

    this._badgeEl = document.createElement('span');
    this._badgeEl.className = 'fw-btn__badge';
    this._badgeEl.hidden = true;

    this._contentWrap.appendChild(this._spinnerEl);
    this._contentWrap.appendChild(this._iconEl);
    this._contentWrap.appendChild(this._labelEl);
    this._contentWrap.appendChild(this._badgeEl);

    this.element.appendChild(this._rippleHost);
    this.element.appendChild(this._contentWrap);

    this._applyContentConfig(this.attributes);
    this._applyClasses();
    this.processTypography(this.attributes.typography);
    this.processBehaviour(this.attributes.behaviour);
    this._bindDefaultBehaviour();
  }

  /**
   * Applies text, icon, and badge from root attributes or nested `content` object.
   * @param {object} [attrs={}]
   */
  _applyContentConfig(attrs = {}) {
    const contentObj =
      attrs.content && typeof attrs.content === 'object' && !Array.isArray(attrs.content)
        ? attrs.content
        : null;

    const isShape = isShapeConfig(contentObj);
    const isTextComponentOrConfig =
      contentObj &&
      !isShape &&
      (typeof contentObj.getElement === 'function' ||
        (typeof Node !== 'undefined' && contentObj instanceof Node) ||
        contentObj.variant !== undefined ||
        contentObj.content !== undefined ||
        contentObj.typography !== undefined ||
        contentObj.fill !== undefined ||
        contentObj.stroke !== undefined ||
        contentObj.shadow !== undefined ||
        contentObj.dimensions !== undefined ||
        contentObj.layout !== undefined ||
        contentObj.behaviour !== undefined ||
        contentObj.identifiers !== undefined ||
        contentObj.css !== undefined);

    let text = 'Button';
    if (attrs.content === null || (attrs.content === undefined && attrs.text === null)) {
      text = null;
    } else if (Array.isArray(attrs.content)) {
      text = attrs.content;
    } else if (typeof attrs.content === 'string') {
      text = attrs.content;
    } else if (isShape) {
      text = contentObj;
    } else if (isTextComponentOrConfig) {
      text = contentObj;
    } else if (contentObj && contentObj.text !== undefined) {
      text = contentObj.text;
    } else if (contentObj) {
      text = contentObj;
    } else if (attrs.content !== undefined) {
      text = attrs.content;
    } else if (attrs.text !== undefined) {
      text = attrs.text;
    }

    this._setLabelContent(text);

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

  _syncDisabledAttr() {
    const isDisabled = Boolean(this.attributes.disabled) || this._isLoading;
    this.element.disabled = isDisabled;
    if (this._isLoading) {
      this.element.setAttribute('aria-busy', 'true');
    } else {
      this.element.removeAttribute('aria-busy');
    }
  }

  /**
   * Processes typography styles shared across all Button variants.
   * @param {object} [override]
   */
  processTypography(override) {
    if (!override || typeof override !== 'object') return;
    this._typography = { ...this._typography, ...override };
    const t = this._typography;
    if (t.fontSize !== undefined) {
      this.element.style.fontSize = typeof t.fontSize === 'number' ? `${t.fontSize}px` : t.fontSize;
    }
    if (t.fontWeight !== undefined) this.element.style.fontWeight = String(t.fontWeight);
    if (t.fontFamily !== undefined) this.element.style.fontFamily = t.fontFamily;
    if (t.color !== undefined) this.element.style.color = t.color;
    if (t.letterSpacing !== undefined) {
      this.element.style.letterSpacing =
        typeof t.letterSpacing === 'number' ? `${t.letterSpacing}px` : t.letterSpacing;
    }
  }

  /**
   * Processes behaviour config shared across all Button variants.
   * Supports booleans or detailed config objects for hoverPull, clickPress, tilt3d, ripple.
   * @param {object} [override]
   */
  processBehaviour(override) {
    if (!override || typeof override !== 'object') return;
    const b = this._behaviour;

    if (typeof override.hoverPull === 'boolean') {
      b.hoverPull = override.hoverPull;
    } else if (override.hoverPull && typeof override.hoverPull === 'object') {
      b.hoverPull = override.hoverPull.enabled !== false;
      if (Number.isFinite(override.hoverPull.maxShiftX)) b.maxShiftX = override.hoverPull.maxShiftX;
      if (Number.isFinite(override.hoverPull.maxShiftY)) b.maxShiftY = override.hoverPull.maxShiftY;
      if (Number.isFinite(override.hoverPull.scale)) b.hoverScale = override.hoverPull.scale;
      if (Number.isFinite(override.hoverPull.duration)) b.hoverDuration = override.hoverPull.duration;
      if (Number.isFinite(override.hoverPull.resetDuration)) {
        b.hoverResetDuration = override.hoverPull.resetDuration;
      }
    }

    if (typeof override.clickPress === 'boolean') {
      b.clickPress = override.clickPress;
    } else if (override.clickPress && typeof override.clickPress === 'object') {
      b.clickPress = override.clickPress.enabled !== false;
      if (Number.isFinite(override.clickPress.pressY)) b.pressY = override.clickPress.pressY;
      if (Number.isFinite(override.clickPress.scale)) b.pressScale = override.clickPress.scale;
      if (Number.isFinite(override.clickPress.duration)) b.pressDuration = override.clickPress.duration;
      if (Number.isFinite(override.clickPress.hold)) b.pressHold = override.clickPress.hold;
      if (Number.isFinite(override.clickPress.resetDuration)) {
        b.pressResetDuration = override.clickPress.resetDuration;
      }
    }

    if (typeof override.tilt3d === 'boolean') {
      b.tilt3d = override.tilt3d;
    } else if (override.tilt3d && typeof override.tilt3d === 'object') {
      b.tilt3d = override.tilt3d.enabled !== false;
      if (Number.isFinite(override.tilt3d.maxDeg)) b.tiltMaxDeg = override.tilt3d.maxDeg;
      if (Number.isFinite(override.tilt3d.perspective)) {
        b.tiltPerspective = override.tilt3d.perspective;
      }
    }

    if (typeof override.ripple === 'boolean') {
      b.ripple = override.ripple;
    } else if (override.ripple && typeof override.ripple === 'object') {
      b.ripple = override.ripple.enabled !== false;
      if (typeof override.ripple.color === 'string') b.rippleColor = override.ripple.color;
      if (Number.isFinite(override.ripple.duration)) b.rippleDuration = override.ripple.duration;
    }

    if (override.reducedMotion !== undefined) {
      b.reducedMotion = override.reducedMotion;
    }
  }

  _isReducedMotion() {
    if (this._behaviour.reducedMotion === 'on') return true;
    if (this._behaviour.reducedMotion === 'off') return false;
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  _setTransform(transition, transform) {
    this.element.style.transition = `${transition}, filter 0.15s ease, opacity 0.15s ease`;
    this.element.style.transform = transform;
  }

  /**
   * Hook for subclasses to react to pointer/selection state changes.
   * @param {'default'|'hover'|'active'} _state
   * @param {MouseEvent} [_event]
   */
  _onInteractionStateChange(_state, _event) {}

  /**
   * Hook for subclasses to react to pointer coordinates inside the button.
   * @param {number} _normX - Normalized 0..1 X
   * @param {number} _normY - Normalized 0..1 Y
   */
  _onPointerMove(_normX, _normY) {}

  _spawnRipple(e) {
    if (!this._behaviour.ripple || this._isReducedMotion()) return;
    const rect = this.element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const size = Math.max(rect.width, rect.height) * 1.6;
    const x = (e.clientX ? e.clientX - rect.left : rect.width / 2) - size / 2;
    const y = (e.clientY ? e.clientY - rect.top : rect.height / 2) - size / 2;

    const wave = document.createElement('span');
    wave.className = 'fw-btn__ripple';
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${x}px`;
    wave.style.top = `${y}px`;
    wave.style.background = this._behaviour.rippleColor;
    wave.style.animationDuration = `${this._behaviour.rippleDuration}ms`;

    this._rippleHost.appendChild(wave);
    const t = setTimeout(() => {
      wave.remove();
      this._rippleTimers.delete(t);
    }, this._behaviour.rippleDuration + 40);
    this._rippleTimers.add(t);
  }

  /**
   * Binds default GPU-only hover pull, 3D tilt, click press-in, and ripple.
   */
  _bindDefaultBehaviour() {
    this._addManagedListener(this.element, 'mouseenter', (e) => {
      if (this.element.disabled) return;
      this._isHovered = true;
      this._onInteractionStateChange('hover', e);
    });

    this._addManagedListener(this.element, 'mousemove', (e) => {
      if (this.element.disabled) return;
      const rect = this.element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      this._onPointerMove(normX, normY);

      if (this._isClicking || this._isReducedMotion()) return;
      if (!this._behaviour.hoverPull && !this._behaviour.tilt3d) return;

      const dx = normX - 0.5;
      const dy = normY - 0.5;

      let zone = 'center';
      if (Math.abs(dx) >= 0.18 || Math.abs(dy) >= 0.18) {
        if (Math.abs(dx) > Math.abs(dy)) {
          zone = dx < 0 ? 'left' : 'right';
        } else {
          zone = dy < 0 ? 'top' : 'bottom';
        }
      }

      if (!this._behaviour.tilt3d && zone === this._activeZone) return;
      this._activeZone = zone;

      const parts = [];
      if (this._behaviour.tilt3d) {
        const rx = (-dy * 2 * this._behaviour.tiltMaxDeg).toFixed(2);
        const ry = (dx * 2 * this._behaviour.tiltMaxDeg).toFixed(2);
        parts.push(`perspective(${this._behaviour.tiltPerspective}px) rotateX(${rx}deg) rotateY(${ry}deg)`);
      }

      if (this._behaviour.hoverPull && zone !== 'center') {
        const shiftX = Math.min(this._behaviour.maxShiftX, rect.width * 0.16);
        const shiftY = Math.min(this._behaviour.maxShiftY, rect.height * 0.22);
        const tx = zone === 'left' ? -shiftX : zone === 'right' ? shiftX : 0;
        const ty = zone === 'top' ? -shiftY : zone === 'bottom' ? shiftY : 0;
        parts.push(`translate(${tx}px, ${ty}px) scale(${this._behaviour.hoverScale})`);
      } else if (this._behaviour.hoverPull && zone === 'center' && !this._behaviour.tilt3d) {
        this._setTransform(
          `transform ${this._behaviour.hoverResetDuration}ms ease-in-out`,
          'translate(0px, 0px) scale(1)'
        );
        return;
      }

      if (parts.length > 0) {
        this._setTransform(
          `transform ${this._behaviour.hoverDuration}ms ease-out`,
          parts.join(' ')
        );
      }
    });

    this._addManagedListener(this.element, 'mouseleave', (e) => {
      this._isHovered = false;
      this._onInteractionStateChange('default', e);
      if (this._isClicking) return;
      this._activeZone = 'center';
      if (!this._isReducedMotion() && (this._behaviour.hoverPull || this._behaviour.tilt3d)) {
        this._setTransform(
          `transform ${this._behaviour.hoverResetDuration}ms ease-in-out`,
          'translate(0px, 0px) scale(1)'
        );
      }
    });

    this._addManagedListener(this.element, 'click', (e) => {
      if (this.element.disabled) return;

      if (this._isToggle) {
        this.setPressed(!this._isPressed);
      }

      this._spawnRipple(e);

      if (!this._behaviour.clickPress || this._isReducedMotion()) return;
      this._isClicking = true;
      this._activeZone = 'center';
      clearTimeout(this._clickHoldTimer);
      clearTimeout(this._clickResetTimer);

      this._onInteractionStateChange('active', e);
      this._setTransform(
        `transform ${this._behaviour.pressDuration}ms ease-out`,
        `translateY(${this._behaviour.pressY}px) scale(${this._behaviour.pressScale})`
      );

      this._clickHoldTimer = setTimeout(() => {
        if (this._destroyed) return;
        this._onInteractionStateChange(this._isHovered ? 'hover' : 'default', e);
        this._setTransform(
          `transform ${this._behaviour.pressResetDuration}ms ease-out`,
          'translate(0px, 0px) scale(1)'
        );
        this._clickResetTimer = setTimeout(() => {
          this._isClicking = false;
        }, this._behaviour.pressResetDuration);
      }, this._behaviour.pressDuration + this._behaviour.pressHold);
    });
  }

  /** @param {string|object|Array} [text=''] */
  setText(text = '') {
    this._setLabelContent(text);
    if (this._contentError && typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error(this._contentError.message);
    }
  }

  /**
   * Handles invalid or null text arguments: logs the error and falls back
   * to stringified text (or empty hidden label when null/undefined).
   * @param {unknown} arg
   * @param {string} [errorMessage='Invalid text argument.']
   */
  _handleTextFallback(arg, errorMessage = 'Invalid text argument.') {
    const err = ErrorHandler.fail('Button.setText', errorMessage);
    this._lastError = err;
    if (typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error(err.message);
    }
    const fallbackText = arg === null || arg === undefined ? '' : String(arg);
    this._labelEl.textContent = fallbackText;
    this._labelEl.hidden = fallbackText.length === 0;
    this._contentNode = this._labelEl;
  }

  /**
   * Internal helper delegating string, Text, Shape, Node, or Array content
   * to BaseComponent's shared recursive content pipeline.
   * @param {string|object|Array|null} [text='']
   */
  _setLabelContent(text = '') {
    this._contentNode = this._labelEl;
    this.processContent(text, {
      container: this._contentWrap,
      insertBefore: this._badgeEl,
      labelEl: this._labelEl,
      forbidButton: true,
      strictTextPrimitive: true,
      itemOrder: 1,
      pointerEventsNone: true,
      source: 'Button',
      onContentNode: (node) => {
        this._contentNode = node;
      },
      onFallback: (arg, reason) => {
        this._handleTextFallback(arg, reason);
      },
    });
  }

  /** @returns {{ success: false, element: null, message: string } | null} */
  validateAndRender() {
    if (this._contentError) return this._contentError;
    this.render();
    return null;
  }

  /** @param {string|object|Array} [content=''] */
  setContent(content = '') {
    this.setText(content);
  }

  /**
   * Sets a leading or trailing icon safely (Node or plain text/emoji, never innerHTML).
   * @param {Node|string|null} icon
   * @param {'left'|'right'} [position='left']
   * @param {boolean} [shouldRender=true]
   */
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

  /**
   * Sets or clears a corner/inline badge safely via textContent.
   * @param {string|number|null} badge
   * @param {boolean} [shouldRender=true]
   */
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

  /** @param {boolean} loading */
  setLoading(loading) {
    this._isLoading = Boolean(loading);
    if (this._isLoading) {
      this._stateClasses.add('fw-btn--loading');
    } else {
      this._stateClasses.delete('fw-btn--loading');
    }
    this._spinnerEl.hidden = !this._isLoading;
    this._syncDisabledAttr();
    this._applyClasses();
  }

  /** @param {boolean} disabled */
  setDisabled(disabled) {
    this.attributes.disabled = Boolean(disabled);
    this._syncDisabledAttr();
  }

  /** @param {boolean} pressed */
  setPressed(pressed) {
    this._isPressed = Boolean(pressed);
    if (this._isPressed) {
      this._stateClasses.add('fw-btn--selected');
    } else {
      this._stateClasses.delete('fw-btn--selected');
    }
    this.element.setAttribute('aria-pressed', String(this._isPressed));
    this._applyClasses();
    if (typeof this.render === 'function') this.render();
  }

  /** @param {object} behaviourUpdate */
  setBehaviour(behaviourUpdate) {
    this.processBehaviour(behaviourUpdate);
  }

  /** @param {object} [typographyUpdate={}] */
  setTypography(typographyUpdate = {}) {
    this.processTypography(typographyUpdate);
    if (typeof this.render === 'function') this.render();
  }

  /**
   * Removes all managed event listeners, timers, and marks component destroyed.
   */
  destroy() {
    if (this._destroyed) return;
    clearTimeout(this._clickHoldTimer);
    clearTimeout(this._clickResetTimer);
    for (const t of this._rippleTimers) clearTimeout(t);
    this._rippleTimers.clear();
    super.destroy();
  }

  /**
   * Returns a plain ComponentReference facade encapsulating internal state.
   * @returns {object}
   */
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
    };
  }
}

export { Button };
