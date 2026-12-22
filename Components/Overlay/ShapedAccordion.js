import { Accordion } from './Accordion.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/**
 * Shape-backed Accordion component hosting <details>/<summary> inside a Shape
 * container with automatic ResizeObserver sizing and live setters.
 */
class ShapedAccordion extends Accordion {
  /**
   * @param {object} [attributes={}]
   * @param {string} [shapeName='rectangle']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-accordion', { wrapHost: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 120,
      minHeight: 44,
      baseAutoWidth: 260,
      baseAutoHeight: 48,
      padX: 28,
      padY: 16,
    };
    initShapeHost(this, shapeName, 'fw-accordion', 'ShapedAccordion');
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver?.disconnect();
      this._resizeObserver = new ResizeObserver(() => {
        if (!this._destroyed && !this._isRenderingSurface) this.render();
      });
      this._resizeObserver.observe(this.element);
      if (this._detailsEl) this._resizeObserver.observe(this._detailsEl);
    }
  }

  validateAndRender() {
    return validateAndRenderShapeHost(this, () => super.validateAndRender());
  }

  render() {
    super.render();
    if (this._dimensions?.height === 'auto') {
      this.element.style.height = 'auto';
      if (this._contentWrap) this._contentWrap.style.height = 'auto';
      this._lastSurfaceW = null;
    }
    renderShapeHostSurface(this, this._shapeSizeDefaults);
    if (this._dimensions?.height === 'auto' && this._contentWrap && this._shape) {
      this._contentWrap.style.height = 'auto';
      const w = this._lastSurfaceW || this._shapeSizeDefaults.baseAutoWidth;
      const safe = this._shape.getSafePadding(w, this._lastSurfaceH || this._shapeSizeDefaults.baseAutoHeight);
      const detailsH = this._detailsEl?.getBoundingClientRect?.().height || this._detailsEl?.scrollHeight || 0;
      const neededH = Math.max(
        this._shapeSizeDefaults.minHeight,
        Math.ceil(detailsH + safe.top + safe.bottom)
      );
      if (neededH !== this._lastSurfaceH) {
        this._lastSurfaceH = neededH;
        this.element.style.height = `${neededH}px`;
        this._shape.render(w, neededH, this._interactionState);
      }
    }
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

export { ShapedAccordion };
