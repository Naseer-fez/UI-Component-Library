import { List } from './List.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/**
 * Shape-backed List component hosting <ul>/<ol> inside a <div> shape container
 * with automatic ResizeObserver boundary scaling and live setters.
 */
class ShapedList extends List {
  /**
   * @param {object} [attributes={}]
   * @param {string} [shapeName='rectangle']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-list', { wrapHost: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 64,
      minHeight: 44,
      baseAutoWidth: 240,
      baseAutoHeight: 120,
      padX: 24,
      padY: 20,
    };
    initShapeHost(this, shapeName, 'fw-list', 'ShapedList');
    this._setupAsyncLoadListeners();
  }

  _setupAsyncLoadListeners() {
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      const onAsyncReady = () => {
        if (this._destroyed) return;
        this._lastSurfaceW = null;
        renderShapeHostSurface(this, this._shapeSizeDefaults);
      };
      const links = document.querySelectorAll('link[data-fw-stylesheet]');
      for (const link of links) {
        if (!link.sheet) {
          this._addManagedListener(link, 'load', onAsyncReady, { once: true });
        }
      }
      if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
        document.fonts.ready.then(onAsyncReady);
      }
    }
  }

  validateAndRender() {
    return validateAndRenderShapeHost(this, () => super.validateAndRender());
  }

  render() {
    super.render();
    this._lastSurfaceW = null;
    renderShapeHostSurface(this, this._shapeSizeDefaults);
    if (this._contentWrap) {
      this._contentWrap.style.overflow = 'hidden';
      this._contentWrap.style.minHeight = '0';
    }
    if (this._listEl) {
      this._listEl.style.overflowY = 'auto';
      this._listEl.style.overflowX = 'hidden';
      this._listEl.style.maxHeight = '100%';
      this._listEl.style.minHeight = '0';
    }
  }

  _afterShapeSurfaceRender(w, h) {
    if (!this._contentWrap || !this._listEl) return;
    this._contentWrap.style.overflow = 'hidden';
    this._contentWrap.style.minHeight = '0';
    this._listEl.style.overflowY = 'auto';
    this._listEl.style.overflowX = 'hidden';
    this._listEl.style.maxHeight = '100%';
    this._listEl.style.minHeight = '0';

    const baseTypographyFs = this._typography?.fontSize
      ? typeof this._typography.fontSize === 'number'
        ? `${this._typography.fontSize}px`
        : String(this._typography.fontSize)
      : '';
    this._listEl.style.fontSize = baseTypographyFs;
    this._listEl.style.lineHeight = '';
    this._listEl.style.gap =
      this.attributes.gap !== undefined
        ? typeof this.attributes.gap === 'number'
          ? `${this.attributes.gap}px`
          : String(this.attributes.gap)
        : '';

    const textNodes = this._listEl.querySelectorAll
      ? this._listEl.querySelectorAll('.fw-content-text')
      : [];
    for (const tn of textNodes) {
      tn.style.fontSize = '';
      tn.style.maxHeight = '';
      if (tn.dataset?.fwFitClamp === '1') {
        tn.style.display = tn.dataset.fwFitPrevDisplay || '';
        tn.style.webkitBoxOrient = tn.dataset.fwFitPrevBoxOrient || '';
        tn.style.webkitLineClamp = tn.dataset.fwFitPrevLineClamp || '';
        delete tn.dataset.fwFitClamp;
      }
      delete tn.dataset.fwFitFont;
    }

    if (!this._fitToContainer || this._dimensions.height === 'auto') {
      return;
    }
    if (!this._contentWrap.clientHeight) {
      this._lastSurfaceW = null;
      return;
    }

    const padTop = parseFloat(this._contentWrap.style.paddingTop) || 0;
    const padBottom = parseFloat(this._contentWrap.style.paddingBottom) || 0;
    const availH = Math.max(1, this._contentWrap.clientHeight - padTop - padBottom);
    if (this._listEl.scrollHeight <= availH + 1) {
      return;
    }

    this._listEl.style.lineHeight = '1.15';
    this._listEl.style.gap = '2px';
    if (this._listEl.scrollHeight <= availH + 1) {
      return;
    }

    const computedFs =
      typeof getComputedStyle === 'function'
        ? parseFloat(getComputedStyle(this._listEl).fontSize)
        : NaN;
    const startFs =
      parseFloat(this._typography?.fontSize) ||
      (Number.isFinite(computedFs) && computedFs > 0 ? computedFs : 16);
    const minFs = Number.isFinite(this.attributes?.minFontSize)
      ? Math.max(4, this.attributes.minFontSize)
      : this._minFontSize || 10;

    if (startFs <= minFs) {
      this._listEl.style.fontSize = `${minFs}px`;
      return;
    }

    let lo = minFs;
    let hi = startFs;
    let best = minFs;
    for (let i = 0; i < 10 && hi - lo > 0.25; i++) {
      const mid = (lo + hi) / 2;
      this._listEl.style.fontSize = `${mid.toFixed(2)}px`;
      if (this._listEl.scrollHeight <= availH + 1) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    this._listEl.style.fontSize = `${best.toFixed(2)}px`;
  }

  _measureShapeContent() {
    const parts = [this._listEl, this._emptyEl].filter(
      (el) => el && el.style.display !== 'none' && (el !== this._listEl || this._items.length > 0)
    );
    let width = 0;
    let height = 0;
    for (const part of parts) {
      const r = part.getBoundingClientRect?.() || { width: 0, height: 0 };
      const pw = Math.max(r.width || 0, part.scrollWidth || 0);
      const ph = Math.max(r.height || 0, part.offsetHeight || 0, part.scrollHeight || 0);
      width = Math.max(width, pw);
      height += ph;
    }
    return { width, height };
  }

  destroy() {
    destroyShapeHost(this);
    super.destroy();
  }

  getReference() {
    const ref = {
      ...super.getReference(),
      ...getShapeHostReference(this),
    };
    this._activeRef = ref;
    return ref;
  }
}

export { ShapedList };
