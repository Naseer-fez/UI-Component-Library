import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';

const ALIGN_MAP = {
  start: 'flex-start',
  end: 'flex-end',
  center: 'center',
  stretch: 'stretch',
  baseline: 'baseline',
};

const JUSTIFY_MAP = {
  start: 'flex-start',
  end: 'flex-end',
  center: 'center',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};

const GLOBAL_STRING_ATTRS = ['title', 'dir', 'lang', 'role', 'accessKey', 'slot', 'contentEditable'];

/**
 * Normalizes `{ children, attributes, ...rest }` into BaseComponent-compatible attributes
 * plus extracted layout/global HTML attributes.
 * @param {object} [rawConfig={}]
 * @returns {{ baseAttrs: object, layoutAttrs: object, children: unknown[] }}
 */
function normalizeContainerConfig(rawConfig = {}) {
  const safe = rawConfig && typeof rawConfig === 'object' && !Array.isArray(rawConfig) ? rawConfig : {};
  const nestedAttrs =
    safe.attributes && typeof safe.attributes === 'object' && !Array.isArray(safe.attributes)
      ? safe.attributes
      : {};

  const merged = { ...safe, ...nestedAttrs };
  delete merged.children;
  delete merged.attributes;

  // Map standard HTML `id` into `identifiers.id` so Identifiers registry tracks it.
  if (typeof merged.id === 'string' && merged.id.trim()) {
    merged.identifiers = {
      ...(merged.identifiers && typeof merged.identifiers === 'object' ? merged.identifiers : {}),
      id: merged.identifiers?.id ?? merged.id,
    };
  }

  // Map standard HTML `style` into `css` so Css helper tracks it.
  if (merged.style !== undefined && merged.css === undefined) {
    merged.css = merged.style;
  }

  const children = Array.isArray(safe.children)
    ? safe.children
    : Array.isArray(safe.content)
      ? safe.content
      : [];

  return { baseAttrs: merged, layoutAttrs: merged, children };
}

/**
 * Shared flexbox grouping container parent class for Row and Column.
 * Extends BaseComponent for identifiers, css, className, events, and destroy().
 * Not a visual design component — provides structural grouping and zero-based child management.
 */
class FlexContainer extends BaseComponent {
  /**
   * @param {object} [config={}]
   * @param {'row'|'column'} [direction='row']
   * @param {string} [baseClass='fw-row']
   */
  constructor(config = {}, direction = 'row', baseClass = 'fw-row') {
    const { baseAttrs, layoutAttrs, children } = normalizeContainerConfig(config);
    super(baseAttrs, baseClass, 'div');

    this._direction = direction === 'column' ? 'column' : 'row';
    this._layoutAttrs = layoutAttrs;
    this._initialChildren = children;
    this._items = [];
    this._childrenMounted = false;
    this._ref = null;

    this._stateClasses.add('fw-layout');
    this._applyGlobalHtmlAttributes(layoutAttrs);
    this._applyLayoutStyles(layoutAttrs);
    this._applyClasses();
  }

  /**
   * Applies standard HTML global attributes (`title`, `hidden`, `dir`, `lang`,
   * `tabIndex`, `role`, `data-*`, `aria-*`, etc.) onto `this.element`.
   * @param {object} attrs
   */
  _applyGlobalHtmlAttributes(attrs = {}) {
    if (!attrs || typeof attrs !== 'object') return;

    if (attrs.hidden !== undefined) {
      this.element.hidden = Boolean(attrs.hidden);
    }
    if (attrs.draggable !== undefined) {
      this.element.draggable = Boolean(attrs.draggable);
    }
    if (attrs.spellcheck !== undefined) {
      this.element.spellcheck = Boolean(attrs.spellcheck);
    }
    if (attrs.tabIndex !== undefined || attrs.tabindex !== undefined) {
      const idx = attrs.tabIndex ?? attrs.tabindex;
      if (idx === null || idx === false) {
        this.element.removeAttribute('tabindex');
      } else {
        this.element.setAttribute('tabindex', String(idx));
      }
    }

    for (const attr of GLOBAL_STRING_ATTRS) {
      if (attrs[attr] !== undefined && attrs[attr] !== null) {
        this.element.setAttribute(attr.toLowerCase(), String(attrs[attr]));
      }
    }

    for (const [key, val] of Object.entries(attrs)) {
      if (val === undefined || val === null) continue;
      if (key.startsWith('data-') || key.startsWith('aria-')) {
        this.element.setAttribute(key, String(val));
      }
    }
  }

  /**
   * Applies flexbox layout properties (`gap`, `align`, `justify`, `wrap`, `reverse`, `dimensions`).
   * @param {object} attrs
   */
  _applyLayoutStyles(attrs = {}) {
    if (!attrs || typeof attrs !== 'object') return;

    const isReverse = Boolean(attrs.reverse);
    const reverseClass = `${this._baseClass}--reverse`;
    if (isReverse) {
      this._stateClasses.add(reverseClass);
    } else {
      this._stateClasses.delete(reverseClass);
    }

    if (attrs.gap !== undefined && attrs.gap !== null) {
      this.element.style.gap = typeof attrs.gap === 'number' ? `${attrs.gap}px` : String(attrs.gap);
    }

    const align = attrs.align ?? attrs.alignItems;
    if (typeof align === 'string' && align.trim()) {
      const key = align.trim().toLowerCase();
      this.element.style.alignItems = ALIGN_MAP[key] || align.trim();
    }

    const justify = attrs.justify ?? attrs.justifyContent;
    if (typeof justify === 'string' && justify.trim()) {
      const key = justify.trim().toLowerCase();
      this.element.style.justifyContent = JUSTIFY_MAP[key] || justify.trim();
    }

    if (attrs.wrap !== undefined) {
      if (typeof attrs.wrap === 'boolean') {
        this.element.style.flexWrap = attrs.wrap ? 'wrap' : 'nowrap';
      } else if (typeof attrs.wrap === 'string' && attrs.wrap.trim()) {
        const w = attrs.wrap.trim().toLowerCase();
        this.element.style.flexWrap = w === 'reverse' ? 'wrap-reverse' : w;
      }
    }

    if (attrs.dimensions && typeof attrs.dimensions === 'object') {
      const dimKeys = ['width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight'];
      for (const k of dimKeys) {
        const v = attrs.dimensions[k];
        if (v !== undefined && v !== null) {
          this.element.style[k] = typeof v === 'number' ? `${v}px` : String(v);
        }
      }
    }
  }

  /**
   * Resolves a child input (Node, ComponentReference, declarative component config, or string)
   * into `{ item, element, owned }` or `{ error }`.
   * @param {unknown} rawItem
   * @returns {{ item?: unknown, element?: Node, owned?: boolean, error?: object }}
   */
  _resolveChildEntry(rawItem) {
    const source = this.constructor.name || 'FlexContainer';

    if (rawItem === undefined || rawItem === null || typeof rawItem === 'boolean') {
      return {
        error: ErrorHandler.fail(source, 'Child item must be a DOM Node, ComponentReference, component config, or string.'),
      };
    }

    if (typeof Node !== 'undefined' && rawItem instanceof Node) {
      return { item: rawItem, element: rawItem, owned: false };
    }

    if (typeof rawItem === 'object' && !Array.isArray(rawItem) && typeof rawItem.getElement === 'function') {
      const el = rawItem.getElement();
      if (!el || !(el instanceof Node)) {
        return { error: ErrorHandler.fail(source, 'ComponentReference.getElement() did not return a valid DOM Node.') };
      }
      return { item: rawItem, element: el, owned: false };
    }

    if (typeof rawItem === 'string' || typeof rawItem === 'number') {
      const textRef = this.createChild('text', 'default', { content: String(rawItem) });
      if (textRef && typeof textRef.getElement === 'function') {
        return { item: textRef, element: textRef.getElement(), owned: true };
      }
      const span = document.createElement('span');
      span.textContent = String(rawItem);
      return { item: span, element: span, owned: true };
    }

    if (typeof rawItem === 'object' && !Array.isArray(rawItem)) {
      if (typeof rawItem.component === 'string' && rawItem.component.trim()) {
        const compType = rawItem.component.trim().toLowerCase();
        const { component: _c, variant = '', ...rest } = rawItem;
        const childAttrs =
          compType === 'row' || compType === 'column'
            ? rest
            : rest.attributes && typeof rest.attributes === 'object' && !rest.content
              ? rest.attributes
              : rest;
        const ref = this.createChild(compType, variant, childAttrs);
        if (!ref || typeof ref.getElement !== 'function') {
          return { error: ErrorHandler.fail(source, `Failed to create child component "${rawItem.component}".`) };
        }
        return { item: ref, element: ref.getElement(), owned: true };
      }

      if (rawItem.content !== undefined || rawItem.variant !== undefined) {
        const { variant = 'default', ...textAttrs } = rawItem;
        const textRef = this.createChild('text', variant, textAttrs);
        if (!textRef || typeof textRef.getElement !== 'function') {
          return { error: ErrorHandler.fail(source, 'Invalid Text configuration in children.') };
        }
        return { item: textRef, element: textRef.getElement(), owned: true };
      }
    }

    return {
      error: ErrorHandler.fail(source, 'Unsupported child item type in children list.'),
    };
  }

  /**
   * Validates and mounts initial `children` during Gateway creation.
   * @returns {{ success: false, element: null, message: string } | null}
   */
  validateAndRender() {
    if (!this._childrenMounted) {
      this._childrenMounted = true;
      for (const rawItem of this._initialChildren) {
        const resolved = this._resolveChildEntry(rawItem);
        if (resolved.error) {
          this.clear();
          return resolved.error;
        }
        this._items.push(resolved);
        this.element.appendChild(resolved.element);
      }
    }
    this.render();
    return null;
  }

  /**
   * Appends one or more items to the end of the container.
   * @param {...unknown} items
   * @returns {object} ComponentReference for chaining
   */
  append(...items) {
    for (const rawItem of items) {
      const resolved = this._resolveChildEntry(rawItem);
      if (resolved.error) {
        if (typeof console !== 'undefined' && typeof console.error === 'function') {
          console.error(resolved.error.message);
        }
        continue;
      }
      this._items.push(resolved);
      this.element.appendChild(resolved.element);
    }
    return this.getReference();
  }

  /**
   * Inserts an item at a zero-based index.
   * @param {number} index
   * @param {unknown} rawItem
   * @returns {object} ComponentReference for chaining
   */
  insert(index, rawItem) {
    const source = this.constructor.name || 'FlexContainer';
    if (!Number.isInteger(index) || index < 0 || index > this._items.length) {
      const err = ErrorHandler.fail(
        source,
        `Index ${index} out of bounds for insert (length ${this._items.length}).`
      );
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error(err.message);
      }
      return this.getReference();
    }

    const resolved = this._resolveChildEntry(rawItem);
    if (resolved.error) {
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error(resolved.error.message);
      }
      return this.getReference();
    }

    const refNode = this._items[index]?.element || null;
    this.element.insertBefore(resolved.element, refNode);
    this._items.splice(index, 0, resolved);
    return this.getReference();
  }

  /**
   * Detaches and returns the last child item (DOM Node or ComponentReference), or null if empty.
   * Does not destroy externally created items.
   * @returns {unknown|null}
   */
  pop() {
    if (this._items.length === 0) return null;
    const entry = this._items.pop();
    if (entry?.element?.parentNode === this.element) {
      this.element.removeChild(entry.element);
    }
    return entry ? entry.item : null;
  }

  /**
   * Detaches and returns the child item at zero-based `index`, or null if out of bounds.
   * Does not destroy externally created items.
   * @param {number} index
   * @returns {unknown|null}
   */
  remove(index) {
    const source = this.constructor.name || 'FlexContainer';
    if (!Number.isInteger(index) || index < 0 || index >= this._items.length) {
      const err = ErrorHandler.fail(
        source,
        `Index ${index} out of bounds for remove (length ${this._items.length}).`
      );
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error(err.message);
      }
      return null;
    }

    const [entry] = this._items.splice(index, 1);
    if (entry?.element?.parentNode === this.element) {
      this.element.removeChild(entry.element);
    }
    return entry ? entry.item : null;
  }

  /**
   * Returns the child item at zero-based `index`, or null if out of bounds.
   * @param {number} index
   * @returns {unknown|null}
   */
  get(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this._items.length) {
      return null;
    }
    return this._items[index].item;
  }

  /**
   * Returns a shallow copy of all mounted child items.
   * @returns {unknown[]}
   */
  getChildren() {
    return this._items.map((entry) => entry.item);
  }

  /**
   * Detaches all child items from the container and destroys internally created ones.
   * @returns {object} ComponentReference for chaining
   */
  clear() {
    for (const entry of this._items) {
      if (entry.element?.parentNode === this.element) {
        this.element.removeChild(entry.element);
      }
      if (entry.owned && entry.item && typeof entry.item.destroy === 'function') {
        entry.item.destroy();
      }
    }
    this._items = [];
    return this.getReference();
  }

  /** @returns {number} */
  count() {
    return this._items.length;
  }

  /**
   * Destroys internally owned children, detaches all children, and cleans up BaseComponent resources.
   */
  destroy() {
    if (this._destroyed) return;
    this.clear();
    super.destroy();
  }

  /**
   * Returns the ComponentReference facade with zero-based collection methods.
   * @returns {object}
   */
  getReference() {
    if (this._ref) return this._ref;
    const self = this;
    this._ref = {
      ...super.getReference(),
      append: (...items) => self.append(...items),
      insert: (index, item) => self.insert(index, item),
      pop: () => self.pop(),
      remove: (index) => self.remove(index),
      get: (index) => self.get(index),
      getChildren: () => self.getChildren(),
      clear: () => self.clear(),
      count: () => self.count(),
      get length() {
        return self.count();
      },
    };
    return this._ref;
  }
}

export { FlexContainer, normalizeContainerConfig };
