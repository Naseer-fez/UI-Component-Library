import { Image } from './Image.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/**
 * Shape-backed Image component hosting an <img> inside a non-interactive
 * Shape container with automatic ResizeObserver sizing, clipping, and live setters.
 */
class ShapedImage extends Image {
  /**
   * @param {object} [attributes={}]
   * @param {string} [shapeName='rectangle']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-image', { wrapHost: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._useShapeSafePadding = false;
    this._afterShapeSurfaceRender = () => this._syncImageShapeClip();
    this._shapeSizeDefaults = {
      minWidth: 44,
      minHeight: 44,
      baseAutoWidth: 160,
      baseAutoHeight: 120,
      padX: 0,
      padY: 0,
    };
    initShapeHost(this, shapeName, 'fw-image', 'ShapedImage');
  }

  validateAndRender() {
    return validateAndRenderShapeHost(this, () => super.validateAndRender());
  }

  render() {
    super.render();
    renderShapeHostSurface(this, this._shapeSizeDefaults);
    this._syncImageShapeClip();
  }

  _syncImageShapeClip() {
    if (!this._shape || !this._imgEl) return;
    if (this._contentWrap) {
      this._contentWrap.style.padding = '0px';
    }

    const mode = this._shape.getRenderMode?.();
    const shapeName = this._shape.constructor?.shapeName || '';

    if (mode === 'css') {
      if (this._contentWrap) this._contentWrap.style.clipPath = '';
      this._imgEl.style.clipPath = '';

      const borderW =
        (typeof getComputedStyle === 'function'
          ? parseFloat(getComputedStyle(this.element).borderTopWidth)
          : 0) ||
        Number(this._shape._state?.stroke?.widths?.[0]) ||
        0;

      let outerRadius = '';
      let innerRadius = '';
      if (shapeName === 'circle') {
        outerRadius = '50%';
        innerRadius = '50%';
      } else if (shapeName === 'pill') {
        outerRadius = '9999px';
        innerRadius = '9999px';
      } else {
        const cr = this._shape._state?.shape?.cornerRadius;
        if (typeof cr === 'number') {
          outerRadius = `${cr}px`;
          innerRadius = `${Math.max(0, cr - borderW)}px`;
        } else if (Array.isArray(cr)) {
          outerRadius = cr.map((v) => `${v}px`).join(' ');
          innerRadius = cr.map((v) => `${Math.max(0, Number(v) - borderW)}px`).join(' ');
        }
      }

      if (this._contentWrap) {
        this._contentWrap.style.borderRadius = innerRadius || outerRadius;
      }
      this._imgEl.style.borderRadius = outerRadius;
      return;
    }

    // SVG mode: clip image to shape silhouette path
    const w =
      this._lastSurfaceW ||
      this.element.clientWidth ||
      parseFloat(this.element.style.width) ||
      0;
    const h =
      this._lastSurfaceH ||
      this.element.clientHeight ||
      parseFloat(this.element.style.height) ||
      0;
    if (w > 0 && h > 0) {
      const eff = this._shape.getEffectiveVisuals({
        interactionState: this._interactionState || 'default',
        isPressed: false,
        states: {},
      });
      const geom = this._shape.buildGeometry(w, h, eff.shape);
      const clipD = geom?.clipPath || geom?.fillPath;
      if (clipD) {
        const clipVal = `path('${clipD}')`;
        if (this._contentWrap) this._contentWrap.style.clipPath = clipVal;
        this._imgEl.style.clipPath = clipVal;
      }
    }
    if (this._contentWrap) this._contentWrap.style.borderRadius = '';
    this._imgEl.style.borderRadius =
      shapeName === 'circle' ? '50%' : shapeName === 'pill' ? '9999px' : '';
  }

  destroy() {
    destroyShapeHost(this);
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      ...getShapeHostReference(this),
    };
  }
}

export { ShapedImage };
