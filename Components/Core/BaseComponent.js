import { Identifiers } from './Identifiers.js';
import { Css } from './Css.js';
import { ErrorHandler } from './ErrorHandler.js';

/**
 * Checks whether a DOM node is a native <button> or contains one.
 * @param {unknown} node
 * @returns {boolean}
 */
function containsInteractiveButton(node) {
  if (!node || typeof node !== 'object') return false;
  if (typeof node.tagName === 'string' && node.tagName.toUpperCase() === 'BUTTON') {
    return true;
  }
  return typeof node.querySelector === 'function' && Boolean(node.querySelector('button'));
}

/**
 * Checks whether a value is a declarative nested Shape configuration object.
 * @param {unknown} value
 * @returns {boolean}
 */
function isShapeConfig(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (typeof Node !== 'undefined' && value instanceof Node) return false;
  if (typeof value.getElement === 'function') return false;
  return value.shape !== undefined;
}

/**
 * Extracts normalized shape name and extra shape options from a Shape config.
 * @param {object} cfg
 * @returns {{ shapeName: string, shapeOptions: object, error: string|null }}
 */
function parseShapeDescriptor(cfg) {
  const raw = cfg?.shape;
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (!clean) {
      return { shapeName: '', shapeOptions: {}, error: 'Nested shape name must be a non-empty string.' };
    }
    return { shapeName: clean, shapeOptions: {}, error: null };
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const { type, ...rest } = raw;
    if (typeof type !== 'string' || !type.trim()) {
      return { shapeName: '', shapeOptions: rest, error: 'Nested shape.type must be a non-empty string.' };
    }
    return { shapeName: type.trim().toLowerCase(), shapeOptions: rest, error: null };
  }
  return {
    shapeName: '',
    shapeOptions: {},
    error: 'Nested shape must be a shape name string or an object with a "type" property.',
  };
}

/**
 * Shared BaseComponent parent class providing common DOM element creation,
 * fw-* class composition, Identifiers & Css integration, managed event/timer
 * tracking, destroy() lifecycle, and base ComponentReference facade.
 */
class BaseComponent {
  static _childFactory = null;
  static _shapeFactory = null;

  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='']
   * @param {string} [tag='div']
   */
  constructor(attributes = {}, baseClass = '', tag = 'div') {
    this.attributes = attributes && typeof attributes === 'object' ? { ...attributes } : {};
    this._baseClass = baseClass;
    this._variantClass = '';
    this._userClass =
      typeof this.attributes.className === 'string' ? this.attributes.className.trim() : '';
    this._stateClasses = new Set();
    this._identifiers = { id: '', className: '', name: '' };
    this._css = {};
    this._lastError = null;
    this._contentError = null;
    this._contentValue = this.attributes.content;
    this._contentMounted = false;
    this._mountedContentNodes = [];
    this._ownedChildRefs = [];
    this._nestedShapeSlots = [];
    this._eventListeners = [];
    this._timers = new Set();
    this._destroyed = false;

    this.element = document.createElement(tag);

    if (typeof this.attributes.ariaLabel === 'string' && this.attributes.ariaLabel.trim()) {
      this.element.setAttribute('aria-label', this.attributes.ariaLabel.trim());
    }

    this.processIdentifiers(this.attributes.identifiers);
    this.processCss(this.attributes.css);
    this._applyClasses();
    this._bindUserEvents(this.attributes.events);
  }

  /**
   * Applies framework base classes, variant/state classes, identifier className, and user className.
   */
  _applyClasses() {
    const parts = [this._baseClass];
    if (this._variantClass) parts.push(this._variantClass);
    for (const cls of this._stateClasses) {
      if (cls) parts.push(cls);
    }
    if (this._identifiers.className) parts.push(this._identifiers.className);
    if (this._userClass) parts.push(this._userClass);
    this.element.className = parts.filter(Boolean).join(' ').trim();
  }

  /**
   * Processes component identifiers (`id`, `className`, `name`) via centralized Identifiers helper.
   * @param {object} [override={}]
   */
  processIdentifiers(override = {}) {
    if (!override || typeof override !== 'object') return;
    Identifiers.unregister(this._identifiers, this.element);
    this._identifiers = Identifiers.apply(this.element, override, this.getReference());
    this._applyClasses();
  }

  /**
   * Processes inline CSS declarations via centralized Css helper.
   * @param {object|string} [override={}]
   */
  processCss(override = {}) {
    if (override === undefined || override === null) return;
    this._css = Css.apply(this.element, override);
  }

  /**
   * Binds event handlers from `attributes.events` and tracks them for destroy().
   * @param {object} [events]
   */
  _bindUserEvents(events) {
    if (!events || typeof events !== 'object') return;
    for (const [eventName, handler] of Object.entries(events)) {
      if (typeof handler !== 'function') continue;
      const wrapped = (e) => {
        if (this.element.disabled || this._destroyed) return;
        handler(e);
      };
      this.element.addEventListener(eventName, wrapped);
      this._eventListeners.push({ target: this.element, eventName, handler: wrapped });
    }
  }

  /**
   * Helper for subclasses to register internal listeners cleaned up on destroy().
   * @param {EventTarget} target
   * @param {string} eventName
   * @param {Function} handler
   * @param {AddEventListenerOptions} [options]
   */
  _addManagedListener(target, eventName, handler, options) {
    target.addEventListener(eventName, handler, options);
    this._eventListeners.push({ target, eventName, handler, options });
  }

  /** @returns {HTMLElement} */
  getElement() {
    return this.element;
  }

  /** @returns {string} */
  getClass() {
    return this.element.className;
  }

  /** @param {string} [cls=''] */
  setClass(cls = '') {
    this._userClass = typeof cls === 'string' ? cls.trim() : '';
    this._applyClasses();
  }

  /** @returns {{ id: string, className: string, name: string }} */
  getIdentifiers() {
    return { ...this._identifiers };
  }

  /** @param {object} [identifiersUpdate={}] */
  setIdentifiers(identifiersUpdate = {}) {
    this.processIdentifiers(identifiersUpdate);
  }

  /** @returns {object|string} */
  getCss() {
    return typeof this._css === 'object' ? { ...this._css } : this._css;
  }

  /** @param {object|string} [cssUpdate={}] */
  setCss(cssUpdate = {}) {
    this.processCss(cssUpdate);
  }

  /**
   * Creates a nested child component (e.g. Text or Button) without auto-appending to document.body.
   * @param {string} componentType
   * @param {string} [variantType='']
   * @param {object} [attributes={}]
   * @returns {object|null}
   */
  createChild(componentType, variantType = '', attributes = {}) {
    if (typeof BaseComponent._childFactory === 'function') {
      return BaseComponent._childFactory(componentType, variantType, attributes);
    }
    return null;
  }

  /**
   * Validates `content` recursively (Shape configs, dimensions/stroke/fill, and Nested Elements Rule).
   * @param {unknown} [contentValue=this.attributes.content]
   * @param {object} [options={}]
   * @param {boolean} [options.forbidButton]
   * @param {string} [options.source='Component']
   * @returns {{ success: false, element: null, message: string } | null}
   */
  validateContent(contentValue = this.attributes.content, options = {}) {
    const source = options.source || this.constructor.name || 'Component';
    const forbidButton =
      options.forbidButton !== undefined
        ? Boolean(options.forbidButton)
        : this.element?.tagName === 'BUTTON';

    if (contentValue === undefined || contentValue === null) return null;
    if (typeof contentValue === 'string' || typeof contentValue === 'number') return null;

    if (Array.isArray(contentValue)) {
      for (const item of contentValue) {
        const itemErr = this.validateContent(item, { forbidButton, source });
        if (itemErr) return itemErr;
      }
      return null;
    }

    if (typeof Node !== 'undefined' && contentValue instanceof Node) {
      if (forbidButton && containsInteractiveButton(contentValue)) {
        return ErrorHandler.fail(
          source,
          'Nested <button> elements are not allowed inside a <button>. Use a <span> or <div> host instead.'
        );
      }
      return null;
    }

    if (typeof contentValue === 'object' && typeof contentValue.getElement === 'function') {
      try {
        const el = contentValue.getElement();
        if (forbidButton && el && containsInteractiveButton(el)) {
          return ErrorHandler.fail(
            source,
            'Nested <button> elements are not allowed inside a <button>. Use a <span> or <div> host instead.'
          );
        }
      } catch (_err) {
        return null;
      }
      return null;
    }

    if (isShapeConfig(contentValue)) {
      const { shapeName, error: descError } = parseShapeDescriptor(contentValue);
      if (descError) {
        return ErrorHandler.fail(source, descError);
      }
      if (typeof BaseComponent._shapeFactory !== 'function') {
        return ErrorHandler.fail(source, 'Shape factory is not initialized.');
      }
      const { error: resolveErr } = BaseComponent._shapeFactory(shapeName, {
        allowedShapes: '*',
        source,
      });
      if (resolveErr) return resolveErr;

      if (contentValue.dimensions !== undefined) {
        if (!contentValue.dimensions || typeof contentValue.dimensions !== 'object' || Array.isArray(contentValue.dimensions)) {
          return ErrorHandler.fail(source, 'Nested shape dimensions must be a plain object.');
        }
        for (const axis of ['width', 'height']) {
          const val = contentValue.dimensions[axis];
          if (val !== undefined && val !== 'auto') {
            if (typeof val === 'number' && (!Number.isFinite(val) || val < 0)) {
              return ErrorHandler.fail(
                source,
                `Nested shape dimensions.${axis} must be a non-negative finite number.`
              );
            }
            if (typeof val !== 'number' && typeof val !== 'string') {
              return ErrorHandler.fail(
                source,
                `Nested shape dimensions.${axis} must be 'auto', a number, or a CSS size string.`
              );
            }
          }
        }
      }

      if (contentValue.stroke !== undefined) {
        if (!contentValue.stroke || typeof contentValue.stroke !== 'object' || Array.isArray(contentValue.stroke)) {
          return ErrorHandler.fail(source, 'Nested shape stroke must be a plain object.');
        }
        if (
          contentValue.stroke.colors !== undefined &&
          typeof contentValue.stroke.colors !== 'string' &&
          !Array.isArray(contentValue.stroke.colors)
        ) {
          return ErrorHandler.fail(
            source,
            'Nested shape stroke.colors must be a color string or an array of color strings.'
          );
        }
        if (
          contentValue.stroke.widths !== undefined &&
          typeof contentValue.stroke.widths !== 'number' &&
          !Array.isArray(contentValue.stroke.widths)
        ) {
          return ErrorHandler.fail(
            source,
            'Nested shape stroke.widths must be a number or an array of numbers.'
          );
        }
      }

      if (
        contentValue.fill &&
        typeof contentValue.fill === 'object' &&
        contentValue.fill.stops !== undefined &&
        !Array.isArray(contentValue.fill.stops)
      ) {
        return ErrorHandler.fail(
          source,
          'Nested shape fill.stops must be an array of gradient stop objects.'
        );
      }

      if (contentValue.content !== undefined) {
        return this.validateContent(contentValue.content, { forbidButton, source });
      }
      return null;
    }

    if (contentValue && typeof contentValue === 'object' && contentValue.content !== undefined) {
      if (typeof contentValue.content === 'object' || Array.isArray(contentValue.content)) {
        return this.validateContent(contentValue.content, { forbidButton, source });
      }
    }

    return null;
  }

  /**
   * Clears previously mounted content nodes, child component refs, and nested shapes.
   */
  clearContent() {
    for (const ref of this._ownedChildRefs) {
      if (ref && typeof ref.destroy === 'function') {
        ref.destroy();
      }
    }
    this._ownedChildRefs = [];
    this._nestedShapeSlots = [];

    for (const node of this._mountedContentNodes) {
      if (node && node.parentNode) {
        node.parentNode.removeChild(node);
      }
    }
    this._mountedContentNodes = [];
  }

  /**
   * Mounts a single content item (string, Node, ComponentReference, Shape config, Text config, or Array)
   * into `container`, tracking owned refs and nodes for automatic destroy() cleanup.
   * @param {unknown} item
   * @param {HTMLElement} container
   * @param {Node|null} insertBefore
   * @param {object} options
   */
  _mountContentItem(item, container, insertBefore, options) {
    const insertNode = (node) => {
      if (!node || !container) return;
      if (insertBefore && insertBefore.parentNode === container) {
        container.insertBefore(node, insertBefore);
      } else {
        container.appendChild(node);
      }
      this._mountedContentNodes.push(node);
    };

    if (item === undefined || item === null) {
      if (typeof options.onFallback === 'function') {
        options.onFallback(item, 'Content argument is null; nothing will be displayed.');
      }
      return;
    }

    if (typeof item === 'string' || (typeof item === 'number' && !options.strictTextPrimitive)) {
      const str = String(item);
      if (options.labelEl && !options.insideGroup) {
        options.labelEl.textContent = str;
        options.labelEl.hidden = str.length === 0;
        options.onContentNode?.(options.labelEl);
      } else {
        const span = document.createElement('span');
        span.className = 'fw-content-text';
        span.textContent = str;
        if (options.itemOrder !== undefined) span.style.order = String(options.itemOrder);
        if (options.pointerEventsNone) span.style.pointerEvents = 'none';
        insertNode(span);
        options.onContentNode?.(span);
      }
      return;
    }

    if (typeof Node !== 'undefined' && item instanceof Node) {
      if (options.forbidButton && containsInteractiveButton(item)) {
        const err = ErrorHandler.fail(
          options.source || 'Component',
          'Nested <button> elements are not allowed inside a <button>. Use a <span> or <div> host instead.'
        );
        this._contentError = err;
        this._lastError = err;
        return;
      }
      if (options.labelEl && !options.insideGroup) {
        options.labelEl.textContent = '';
        options.labelEl.hidden = true;
      }
      if (item.style) {
        if (options.itemOrder !== undefined) item.style.order = String(options.itemOrder);
        if (options.pointerEventsNone) item.style.pointerEvents = 'none';
      }
      insertNode(item);
      options.onContentNode?.(item);
      return;
    }

    if (Array.isArray(item)) {
      if (options.labelEl && !options.insideGroup) {
        options.labelEl.textContent = '';
        options.labelEl.hidden = true;
      }
      const groupEl = document.createElement('span');
      groupEl.className = 'fw-content-group';
      if (options.itemOrder !== undefined) groupEl.style.order = String(options.itemOrder);
      if (options.pointerEventsNone) groupEl.style.pointerEvents = 'none';
      insertNode(groupEl);

      for (const child of item) {
        this._mountContentItem(child, groupEl, null, {
          ...options,
          labelEl: null,
          insideGroup: true,
          itemOrder: undefined,
        });
      }
      options.onContentNode?.(groupEl);
      return;
    }

    if (typeof item === 'object') {
      if (typeof item.getElement === 'function') {
        try {
          const el = item.getElement();
          if (options.forbidButton && el && containsInteractiveButton(el)) {
            const err = ErrorHandler.fail(
              options.source || 'Component',
              'Nested <button> elements are not allowed inside a <button>. Use a <span> or <div> host instead.'
            );
            this._contentError = err;
            this._lastError = err;
            return;
          }
          if (el) {
            if (options.labelEl && !options.insideGroup) {
              options.labelEl.textContent = '';
              options.labelEl.hidden = true;
            }
            if (el.style) {
              if (options.itemOrder !== undefined) el.style.order = String(options.itemOrder);
              if (options.pointerEventsNone) el.style.pointerEvents = 'none';
            }
            insertNode(el);
            options.onContentNode?.(el, item);
            return;
          }
          options.onFallback?.(item, 'ComponentReference returned a null element.');
          return;
        } catch (err) {
          options.onFallback?.(item, err?.message || 'Failed to mount ComponentReference.');
          return;
        }
      }

      if (isShapeConfig(item)) {
        const slot = new _NestedShapeSlot(item, {
          forbidButton: options.forbidButton,
          source: options.source || 'NestedShape',
        });
        if (slot._contentError) {
          this._contentError = slot._contentError;
          this._lastError = slot._contentError;
          slot.destroy();
          return;
        }
        if (options.labelEl && !options.insideGroup) {
          options.labelEl.textContent = '';
          options.labelEl.hidden = true;
        }
        const slotEl = slot.getElement();
        if (options.itemOrder !== undefined) slotEl.style.order = String(options.itemOrder);
        insertNode(slotEl);
        this._ownedChildRefs.push(slot);
        this._nestedShapeSlots.push(slot);
        options.onContentNode?.(slotEl, slot);
        return;
      }

      const { variant = 'default', ...textAttrs } = item;
      try {
        const textRef = this.createChild('text', variant, textAttrs);
        if (textRef && typeof textRef.getElement === 'function') {
          const textEl = textRef.getElement();
          if (options.labelEl && !options.insideGroup) {
            options.labelEl.textContent = '';
            options.labelEl.hidden = true;
          }
          if (options.itemOrder !== undefined) textEl.style.order = String(options.itemOrder);
          if (options.pointerEventsNone) textEl.style.pointerEvents = 'none';
          insertNode(textEl);
          this._ownedChildRefs.push(textRef);
          options.onContentNode?.(textEl, textRef);
          return;
        }
        options.onFallback?.(item, 'Invalid Text configuration.');
        return;
      } catch (err) {
        options.onFallback?.(item, err?.message || 'Invalid Text configuration.');
        return;
      }
    }

    options.onFallback?.(item, `Expected string, object, Node, or array, received ${typeof item}.`);
  }

  /**
   * Shared recursive content pipeline for all components extending BaseComponent.
   * Supports plain strings, Text configs / UI.createText() refs, Shape configs,
   * DOM Nodes, and arrays of children.
   * @param {unknown} contentValue
   * @param {object} [slotOptions={}]
   */
  processContent(contentValue, slotOptions = {}) {
    const container = slotOptions.container || this.element;
    const insertBefore = slotOptions.insertBefore || null;

    const validationErr = this.validateContent(contentValue, {
      forbidButton: slotOptions.forbidButton,
      source: slotOptions.source,
    });
    if (validationErr) {
      this._contentError = validationErr;
      this._lastError = validationErr;
      return;
    }

    this._contentMounted = true;
    this._contentValue = contentValue;
    this._contentError = null;
    this.clearContent();

    this._mountContentItem(contentValue, container, insertBefore, slotOptions);
  }

  /**
   * Renders all owned nested Shape slots inside optional `maxBounds`.
   * @param {{ maxWidth?: number, maxHeight?: number }|null} [maxBounds=null]
   */
  renderNestedShapes(maxBounds = null) {
    for (const slot of this._nestedShapeSlots) {
      if (slot && typeof slot.render === 'function') {
        slot.render(maxBounds);
      }
    }
  }

  /**
   * Measures visible children inside `container` without including `container`'s own padding,
   * making repeated render() / ResizeObserver passes idempotent in both browser and jsdom.
   * @param {HTMLElement} [container=this.element]
   * @param {number} [gap=4]
   * @returns {{ width: number, height: number }}
   */
  getNestedContentSize(container = this.element, gap = 4) {
    if (!container) return { width: 0, height: 0 };
    const children = Array.from(container.children || []).filter((c) => !c.hidden);
    if (children.length > 0) {
      let domW = 0;
      let domH = 0;
      let hasDomLayout = false;
      for (const child of children) {
        const w = child.offsetWidth || 0;
        const h = child.offsetHeight || 0;
        if (w > 0 || h > 0) {
          hasDomLayout = true;
          domW += w;
          domH = Math.max(domH, h);
        }
      }
      if (hasDomLayout) {
        if (children.length > 1) domW += (children.length - 1) * gap;
        return { width: domW, height: domH };
      }

      let totalW = 0;
      let maxH = 0;
      for (const child of children) {
        const cw = parseFloat(child.style?.width) || 0;
        const ch = parseFloat(child.style?.height) || 0;
        if (cw > 0 || ch > 0) {
          totalW += cw;
          maxH = Math.max(maxH, ch);
        } else if (child.classList?.contains('fw-content-group')) {
          const groupSize = this.getNestedContentSize(child, 8);
          totalW += groupSize.width;
          maxH = Math.max(maxH, groupSize.height);
        } else if (child.textContent && child.textContent.trim().length > 0) {
          totalW += Math.max(14, child.textContent.trim().length * 7);
          maxH = Math.max(maxH, 18);
        }
      }
      if (children.length > 1) {
        totalW += (children.length - 1) * gap;
      }
      return { width: totalW, height: maxH };
    }
    if (container.offsetWidth > 0 || container.offsetHeight > 0) {
      return { width: container.offsetWidth, height: container.offsetHeight };
    }
    const text = (container.textContent || '').trim();
    if (!text) return { width: 0, height: 0 };
    return { width: Math.max(14, text.length * 7), height: 18 };
  }

  /** @returns {unknown} */
  getContent() {
    return this._contentValue;
  }

  /** @param {unknown} [content=''] */
  setContent(content = '') {
    this.processContent(content, {
      forbidButton: this.element?.tagName === 'BUTTON',
      source: this.constructor.name || 'BaseComponent',
    });
    if (this._contentError && typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error(this._contentError.message);
    }
    this.render();
  }

  /**
   * Default validation + mount + render lifecycle inherited by all future components.
   * @returns {{ success: false, element: null, message: string } | null}
   */
  validateAndRender() {
    if (this._contentError) return this._contentError;
    if (!this._contentMounted && this.attributes.content !== undefined) {
      this.processContent(this.attributes.content, {
        forbidButton: this.element?.tagName === 'BUTTON',
        source: this.constructor.name || 'BaseComponent',
      });
      if (this._contentError) return this._contentError;
    }
    this.render();
    return null;
  }

  /**
   * Default render hook updating nested shapes in place.
   */
  render() {
    this.renderNestedShapes(null);
  }

  /**
   * Removes all managed event listeners, timers, owned child refs, nested shapes,
   * identifier registrations, and marks component destroyed.
   */
  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this.clearContent();
    Identifiers.unregister(this._identifiers, this.element);
    for (const id of this._timers) {
      clearTimeout(id);
      clearInterval(id);
    }
    this._timers.clear();
    for (const { target, eventName, handler, options } of this._eventListeners) {
      target.removeEventListener(eventName, handler, options);
    }
    this._eventListeners = [];
  }

  /**
   * Returns a plain ComponentReference facade encapsulating internal state.
   * @returns {object}
   */
  getReference() {
    return {
      getElement: () => this.getElement(),
      getClass: () => this.getClass(),
      setClass: (cls = '') => this.setClass(cls),
      getIdentifiers: () => this.getIdentifiers(),
      setIdentifiers: (identifiers = {}) => this.setIdentifiers(identifiers),
      getCss: () => this.getCss(),
      setCss: (css = {}) => this.setCss(css),
      getContent: () => this.getContent(),
      setContent: (content = '') => this.setContent(content),
      destroy: () => this.destroy(),
    };
  }
}

/**
 * Internal non-interactive <span> Shape host used by BaseComponent's recursive content pipeline.
 * Inherits Identifiers, Css, recursive processContent(), and destroy() directly from BaseComponent,
 * enforces no 44px touch-target floor, and keeps inner shadow/backdrop-filter effects light.
 */
class _NestedShapeSlot extends BaseComponent {
  /**
   * @param {object} [cfg={}]
   * @param {object} [options={}]
   */
  constructor(cfg = {}, options = {}) {
    const slotAttrs = {
      className: typeof cfg.className === 'string' ? cfg.className : '',
      identifiers: cfg.identifiers,
      css: cfg.css,
      ariaLabel: cfg.ariaLabel,
    };
    super(slotAttrs, 'fw-shape-box', 'span');

    this._shape = null;
    this._dimensions = {
      width: cfg.dimensions?.width ?? 'auto',
      height: cfg.dimensions?.height ?? 'auto',
    };
    this._resolvedWidth = 0;
    this._resolvedHeight = 0;

    const { shapeName, shapeOptions, error: descError } = parseShapeDescriptor(cfg);
    if (descError) {
      this._contentError = ErrorHandler.fail(options.source || 'NestedShape', descError);
      return;
    }

    if (typeof BaseComponent._shapeFactory !== 'function') {
      this._contentError = ErrorHandler.fail(
        options.source || 'NestedShape',
        'Shape factory is not initialized.'
      );
      return;
    }

    const { ShapeClass, error: resolveErr } = BaseComponent._shapeFactory(shapeName, {
      allowedShapes: '*',
      source: options.source || 'NestedShape',
    });
    if (resolveErr || !ShapeClass) {
      this._contentError = resolveErr;
      return;
    }

    const resolvedKey = ShapeClass.shapeName || shapeName;
    this._variantClass = `fw-shape-box--${resolvedKey} fw-shape-box--nested`;
    this._applyClasses();

    this._contentWrap = document.createElement('span');
    this._contentWrap.className = 'fw-shape-box__content';
    if (cfg.typography && typeof cfg.typography === 'object') {
      const t = cfg.typography;
      if (t.fontSize !== undefined) {
        this._contentWrap.style.fontSize =
          typeof t.fontSize === 'number' ? `${t.fontSize}px` : String(t.fontSize);
      }
      if (t.fontWeight !== undefined) this._contentWrap.style.fontWeight = String(t.fontWeight);
      if (t.fontFamily !== undefined) this._contentWrap.style.fontFamily = String(t.fontFamily);
      if (t.color !== undefined) this._contentWrap.style.color = String(t.color);
      if (t.letterSpacing !== undefined) {
        this._contentWrap.style.letterSpacing =
          typeof t.letterSpacing === 'number' ? `${t.letterSpacing}px` : String(t.letterSpacing);
      }
    }
    this.element.appendChild(this._contentWrap);

    const padOption = shapeOptions.pad !== undefined ? shapeOptions.pad : 12;
    this._shape = new ShapeClass({ classPrefix: 'fw-shape-box', pad: padOption });
    this._shape.mount(this.element, {
      insertBefore: this._contentWrap,
      contentEl: this._contentWrap,
    });

    if (Object.keys(shapeOptions).length > 0) {
      this._shape.processShape(shapeOptions);
    }
    if (cfg.fill !== undefined) this._shape.processFill(cfg.fill);
    if (cfg.stroke !== undefined) this._shape.processStroke(cfg.stroke);
    if (cfg.shadow !== undefined) this._shape.processShadow(cfg.shadow);

    if (cfg.content !== undefined && cfg.content !== null) {
      this.processContent(cfg.content, {
        container: this._contentWrap,
        forbidButton: options.forbidButton,
        source: options.source || 'NestedShape',
        pointerEventsNone: true,
      });
    }
  }

  /**
   * Resolves concrete inner shape dimensions without any 44px touch-target floor,
   * clamping explicit/auto dimensions inside `maxBounds` when parent size is fixed.
   * @param {{ maxWidth?: number, maxHeight?: number }|null} maxBounds
   * @returns {{ w: number, h: number }}
   */
  _resolveSize(maxBounds = null) {
    const { width, height } = this._dimensions;
    const isSquarePolicy = this._shape?.getAspectPolicy() === '1:1';

    if (width === 'auto' || height === 'auto') {
      this.renderNestedShapes(null);
    }

    const measured = this.getNestedContentSize(this._contentWrap);
    let w;
    let h;

    if (width === 'auto' || height === 'auto') {
      let autoW = Math.max(24, measured.width + 16);
      let autoH = Math.max(24, measured.height + 16);
      for (let pass = 0; pass < 4; pass++) {
        const s = this._shape.getSafePadding(autoW, autoH);
        const nextW = Math.max(24, measured.width + s.left + s.right);
        const nextH = Math.max(24, measured.height + s.top + s.bottom);
        autoW = isSquarePolicy ? Math.max(nextW, nextH) : nextW;
        autoH = isSquarePolicy ? Math.max(nextW, nextH) : nextH;
      }
      w = width === 'auto' ? autoW : typeof width === 'number' ? Math.max(1, width) : parseFloat(width) || autoW;
      h = height === 'auto' ? autoH : typeof height === 'number' ? Math.max(1, height) : parseFloat(height) || autoH;
    } else {
      w = typeof width === 'number' ? Math.max(1, width) : parseFloat(width) || 24;
      h = typeof height === 'number' ? Math.max(1, height) : parseFloat(height) || 24;
    }

    if (isSquarePolicy) {
      const side =
        width !== 'auto' && height === 'auto'
          ? w
          : height !== 'auto' && width === 'auto'
            ? h
            : Math.max(w, h);
      w = side;
      h = side;
    }

    if (maxBounds && typeof maxBounds === 'object') {
      const maxW = Number.isFinite(maxBounds.maxWidth) ? Math.max(1, maxBounds.maxWidth) : Infinity;
      const maxH = Number.isFinite(maxBounds.maxHeight) ? Math.max(1, maxBounds.maxHeight) : Infinity;
      if (isSquarePolicy) {
        const cap = Math.min(maxW, maxH);
        if (Number.isFinite(cap) && w > cap) {
          w = cap;
          h = cap;
        }
      } else {
        if (Number.isFinite(maxW)) w = Math.min(w, maxW);
        if (Number.isFinite(maxH)) h = Math.min(h, maxH);
      }
    }

    this.element.style.width = `${w}px`;
    this.element.style.height = `${h}px`;
    this._resolvedWidth = w;
    this._resolvedHeight = h;
    return { w, h };
  }

  /**
   * Renders this nested shape and recursively fits child shapes inside its safe zone.
   * @param {{ maxWidth?: number, maxHeight?: number }|null} [maxBounds=null]
   */
  render(maxBounds = null) {
    if (this._destroyed || !this._shape) return;
    const { w, h } = this._resolveSize(maxBounds);
    const safe = this._shape.getSafePadding(w, h);
    this._contentWrap.style.padding = `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px`;

    this.renderNestedShapes({
      maxWidth: Math.max(1, w - safe.left - safe.right),
      maxHeight: Math.max(1, h - safe.top - safe.bottom),
    });

    this._shape.render(w, h, {
      interactionState: 'default',
      isPressed: false,
      states: {},
    });
  }

  destroy() {
    if (this._destroyed) return;
    if (this._shape) {
      this._shape.destroy();
      this._shape = null;
    }
    super.destroy();
  }
}

export { BaseComponent, isShapeConfig, containsInteractiveButton };
