import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';
import { applyTypographyStyles } from '../Core/InteractiveBehaviour.js';

function isComponentDescriptor(val) {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  if (typeof Node !== 'undefined' && val instanceof Node) return false;
  if (typeof val.getElement === 'function') return false;
  return typeof val.component === 'string' && val.component.trim().length > 0;
}

function isItemConfig(val) {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  if (typeof Node !== 'undefined' && val instanceof Node) return false;
  if (typeof val.getElement === 'function') return false;
  if (isComponentDescriptor(val)) return false;
  return (
    val.content !== undefined ||
    val.shape !== undefined ||
    val.fill !== undefined ||
    val.stroke !== undefined ||
    val.shadow !== undefined ||
    val.css !== undefined ||
    val.className !== undefined ||
    val.href !== undefined ||
    val.value !== undefined ||
    val.htmlAttributes !== undefined
  );
}

/**
 * Parent List component managing <ul> / <ol> and <li> items with full HTML
 * list attributes, Table-style array mutation methods, declarative component
 * items, per-item shape/style configs, and boundary-aware scaling.
 */
class List extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-list']
   * @param {object} [options={}]
   * @param {boolean} [options.wrapHost=false] - Used by ShapedList to keep <ul>/<ol> valid inside a <div> shape host.
   */
  constructor(attributes = {}, baseClass = 'fw-list', options = {}) {
    const safeAttrs = attributes && typeof attributes === 'object' ? { ...attributes } : {};
    const ordered = Boolean(safeAttrs.ordered || safeAttrs.tag === 'ol');
    const listTag = ordered ? 'ol' : 'ul';
    const useHost = Boolean(options.wrapHost);

    super(safeAttrs, useHost ? `${baseClass}-host` : baseClass, useHost ? 'div' : listTag);

    this._isWrappedHost = useHost;
    this._ordered = ordered;
    this._items = [];
    this._itemElements = [];
    this._itemOwnedRefs = [];
    this._dimensions = { width: 'auto', height: 'auto' };
    this._typography = {};

    if (useHost) {
      this._contentWrap = document.createElement('div');
      this._contentWrap.className = 'fw-list__content';
      this.element.appendChild(this._contentWrap);

      this._listEl = document.createElement(listTag);
      this._listEl.className = 'fw-list';
      this._contentWrap.appendChild(this._listEl);

      this._emptyEl = document.createElement('div');
      this._emptyEl.className = 'fw-list__empty';
      this._emptyEl.style.display = 'none';
      this._contentWrap.appendChild(this._emptyEl);
    } else {
      this._listEl = this.element;
      if (this._adoptedExistingElement) {
        this._ordered = this._listEl.tagName === 'OL';
        this._indexAdoptedItems();
      }
    }

    this._variantClass = this._ordered ? 'fw-list--ordered' : 'fw-list--unordered';
    this._applyListStateClasses();
    this._applyListAttributes();
    this._initFromAttributes();
  }

  _indexAdoptedItems() {
    const lis = Array.from(this._listEl.children).filter((el) => el.tagName === 'LI');
    this._itemElements = lis;
    this._items = lis.map((li) => li.textContent ?? '');
  }

  _applyListStateClasses() {
    const layout = typeof this.attributes.layout === 'string'
      ? this.attributes.layout.trim().toLowerCase()
      : 'vertical';
    if (layout === 'horizontal' || layout === 'grid') {
      this._stateClasses.add(`fw-list--${layout}`);
    }
    if (this.attributes.hoverable) this._stateClasses.add('fw-list--hoverable');
    if (this.attributes.divided) this._stateClasses.add('fw-list--divided');
    if (this.attributes.compact) this._stateClasses.add('fw-list--compact');
    this._applyClasses();
  }

  _applyListAttributes() {
    if (this._ordered) {
      if (typeof this.attributes.type === 'string' && this.attributes.type.trim()) {
        this._listEl.setAttribute('type', this.attributes.type.trim());
      }
      if (Number.isInteger(this.attributes.start)) {
        this._listEl.setAttribute('start', String(this.attributes.start));
      }
      if (this.attributes.reversed) {
        this._listEl.setAttribute('reversed', '');
      }
    }

    if (typeof this.attributes.marker === 'string' && this.attributes.marker.trim()) {
      this._listEl.style.listStyleType = this.attributes.marker.trim();
    }
    if (this.attributes.gap !== undefined) {
      this._listEl.style.gap =
        typeof this.attributes.gap === 'number'
          ? `${this.attributes.gap}px`
          : String(this.attributes.gap);
    }
    if (this.attributes.layout === 'grid' && Number.isInteger(this.attributes.columns) && this.attributes.columns > 0) {
      this._listEl.style.gridTemplateColumns = `repeat(${this.attributes.columns}, minmax(0, 1fr))`;
    }
  }

  _initFromAttributes() {
    if (Array.isArray(this.attributes.items)) {
      this._items = [...this.attributes.items];
    }
    if (this.attributes.dimensions) {
      this.processDimensions(this.attributes.dimensions);
    }
    if (this.attributes.typography) {
      this.processTypography(this.attributes.typography);
    }
  }

  validateAndRender() {
    if (this._initError) return this._initError;
    if (this.attributes.items !== undefined && !Array.isArray(this.attributes.items)) {
      return ErrorHandler.fail('List', 'items must be an array.');
    }
    this.render();
    return null;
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

  processTypography(override) {
    const incoming = override !== undefined ? override : this.attributes.typography;
    if (!incoming || typeof incoming !== 'object') return;
    this._typography = applyTypographyStyles(this._listEl, this._typography, incoming);
  }

  _destroyItemChildren() {
    for (const ref of this._itemOwnedRefs) {
      if (ref && typeof ref.destroy === 'function') {
        ref.destroy();
      }
    }
    this._itemOwnedRefs = [];
  }

  _populateItem(li, rawItem) {
    let contentVal = rawItem;
    let itemShape = this.attributes.itemShape;
    let itemFill = this.attributes.itemFill;
    let itemStroke = this.attributes.itemStroke;
    let itemShadow;
    let itemCss = this.attributes.itemCss;
    let itemClass = '';

    if (isItemConfig(rawItem)) {
      contentVal = rawItem.content ?? '';
      if (rawItem.shape !== undefined) itemShape = rawItem.shape;
      if (rawItem.fill !== undefined) itemFill = rawItem.fill;
      if (rawItem.stroke !== undefined) itemStroke = rawItem.stroke;
      if (rawItem.shadow !== undefined) itemShadow = rawItem.shadow;
      if (rawItem.css !== undefined) itemCss = rawItem.css;
      if (typeof rawItem.className === 'string') itemClass = rawItem.className.trim();
      if (Number.isInteger(rawItem.value) && this._ordered) {
        li.setAttribute('value', String(rawItem.value));
      }
      if (rawItem.htmlAttributes && typeof rawItem.htmlAttributes === 'object') {
        for (const [k, v] of Object.entries(rawItem.htmlAttributes)) {
          if (v !== null && v !== undefined && v !== false) {
            li.setAttribute(k, v === true ? '' : String(v));
          }
        }
      }
      if (typeof rawItem.href === 'string' && rawItem.href.trim()) {
        const linkRef = this.createChild('link', rawItem.variant || 'default', {
          href: rawItem.href,
          target: rawItem.target,
          rel: rawItem.rel,
          content: contentVal,
        });
        if (linkRef && typeof linkRef.getElement === 'function') {
          this._itemOwnedRefs.push(linkRef);
          li.appendChild(linkRef.getElement());
          return;
        }
      }
    }

    if (itemClass) {
      li.className = `fw-list__item ${itemClass}`;
    }
    if (itemCss && typeof itemCss === 'object') {
      Object.assign(li.style, itemCss);
    }
    if (this.attributes.itemPadding !== undefined) {
      li.style.padding =
        typeof this.attributes.itemPadding === 'number'
          ? `${this.attributes.itemPadding}px`
          : String(this.attributes.itemPadding);
    }

    if (isComponentDescriptor(contentVal)) {
      const { component, variant = '', ...compAttrs } = contentVal;
      const ref = this.createChild(component, variant, compAttrs);
      if (ref && typeof ref.getElement === 'function') {
        this._itemOwnedRefs.push(ref);
        li.appendChild(ref.getElement());
        return;
      }
    }

    if (itemShape || itemFill || itemStroke || itemShadow) {
      this._mountItemContent(li, {
        shape: itemShape || 'rectangle',
        fill: itemFill,
        stroke: itemStroke,
        shadow: itemShadow,
        content: contentVal,
      });
      return;
    }

    this._mountItemContent(li, contentVal);
  }

  _mountItemContent(li, value) {
    if (value === null || value === undefined) return;
    if (typeof value === 'string' || typeof value === 'number') {
      const span = document.createElement('span');
      span.className = 'fw-content-text';
      span.textContent = String(value);
      li.appendChild(span);
      return;
    }
    if (typeof Node !== 'undefined' && value instanceof Node) {
      li.appendChild(value);
      return;
    }
    if (typeof value === 'object' && typeof value.getElement === 'function') {
      const el = value.getElement();
      if (el) li.appendChild(el);
      return;
    }
    if (Array.isArray(value)) {
      for (const child of value) {
        this._mountItemContent(li, child);
      }
      return;
    }
    if (typeof value === 'object') {
      this._mountContentItem(value, li, null, { source: 'List' });
    }
  }

  render() {
    this._destroyItemChildren();
    this.clearContent();
    this._listEl.innerHTML = '';
    this._itemElements = [];

    if (this._emptyEl) {
      if (this._items.length === 0 && typeof this.attributes.emptyText === 'string' && this.attributes.emptyText) {
        this._emptyEl.textContent = this.attributes.emptyText;
        this._emptyEl.style.display = '';
      } else {
        this._emptyEl.style.display = 'none';
      }
    }

    for (let i = 0; i < this._items.length; i++) {
      const li = document.createElement('li');
      li.className = 'fw-list__item';
      this._populateItem(li, this._items[i]);
      this._listEl.appendChild(li);
      this._itemElements.push(li);
    }

    if (this._fitToContainer && !this._isWrappedHost) {
      this.fitTextContent(null, { container: this._listEl });
    }
    super.render();
  }

  /**
   * Appends an item to the end of the list and returns its new index.
   * @param {unknown} item
   * @returns {number}
   */
  appendItem(item) {
    this._items.push(item);
    this.render();
    return this._items.length - 1;
  }

  /**
   * Prepends an item to the start of the list and returns 0.
   * @param {unknown} item
   * @returns {number}
   */
  prependItem(item) {
    this._items.unshift(item);
    this.render();
    return 0;
  }

  /**
   * Inserts an item at `index` (clamped to `[0, length]`) and returns the resolved index.
   * @param {number} index
   * @param {unknown} item
   * @returns {number}
   */
  insertItem(index, item) {
    const idx = Math.max(0, Math.min(Number(index) || 0, this._items.length));
    this._items.splice(idx, 0, item);
    this.render();
    return idx;
  }

  /**
   * Deletes the item at `index` and returns whether it succeeded.
   * @param {number} index
   * @returns {boolean}
   */
  deleteItem(index) {
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= this._items.length) return false;
    this._items.splice(idx, 1);
    this.render();
    return true;
  }

  /**
   * Removes and returns the last item from the list.
   * @returns {unknown}
   */
  popItem() {
    if (this._items.length === 0) return undefined;
    const removed = this._items.pop();
    this.render();
    return removed;
  }

  /**
   * Removes and returns the first item from the list.
   * @returns {unknown}
   */
  shiftItem() {
    if (this._items.length === 0) return undefined;
    const removed = this._items.shift();
    this.render();
    return removed;
  }

  /** @param {number} index */
  getItem(index) {
    return this._items[index];
  }

  /**
   * Replaces the item at `index` and re-renders.
   * @param {number} index
   * @param {unknown} value
   * @returns {boolean}
   */
  setItem(index, value) {
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= this._items.length) return false;
    this._items[idx] = value;
    this.render();
    return true;
  }

  /** @returns {unknown[]} */
  getItems() {
    return [...this._items];
  }

  /** @param {unknown[]} [items=[]] */
  setItems(items = []) {
    if (!Array.isArray(items)) return;
    this._items = [...items];
    this.render();
  }

  /** @returns {number} */
  getItemCount() {
    return this._items.length;
  }

  /** @param {number} index @returns {HTMLLIElement|null} */
  getItemElement(index) {
    return this._itemElements[index] ?? null;
  }

  /** @returns {HTMLUListElement|HTMLOListElement} */
  getListElement() {
    return this._listEl;
  }

  clear() {
    this._items = [];
    this.render();
  }

  destroy() {
    this._destroyItemChildren();
    super.destroy();
  }

  getReference() {
    const ref = {
      ...super.getReference(),
      appendItem: (item) => this.appendItem(item),
      prependItem: (item) => this.prependItem(item),
      insertItem: (index, item) => this.insertItem(index, item),
      deleteItem: (index) => this.deleteItem(index),
      popItem: () => this.popItem(),
      shiftItem: () => this.shiftItem(),
      getItem: (index) => this.getItem(index),
      setItem: (index, value) => this.setItem(index, value),
      getItems: () => this.getItems(),
      setItems: (items) => this.setItems(items),
      getItemCount: () => this.getItemCount(),
      getItemElement: (index) => this.getItemElement(index),
      getListElement: () => this.getListElement(),
      clear: () => this.clear(),
      setDimensions: (dims) => {
        this.processDimensions(dims);
        this.render();
      },
      setTypography: (typo) => this.processTypography(typo),
    };
    this._activeRef = ref;
    return ref;
  }
}

export { List };
