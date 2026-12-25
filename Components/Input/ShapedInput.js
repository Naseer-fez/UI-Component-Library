import { Input } from './Input.js';
import {
  validateShapeHostAttributes,
  resolveShapeHostSize,
  mountShapeOnHost,
} from '../Core/ShapeHost.js';

/**
 * Shape-backed Input class composing any registered Shape from ShapeRegistry
 * onto Input's wrapper, positioning the native <input> inside the shape's
 * safe content zone (`getSafePadding`) and forwarding hover/focus/click states.
 */
class ShapedInput extends Input {
  /**
   * @param {object} [attributes={}]
   * @param {string} [shapeName='rectangle']
   * @param {object} [options={}]
   * @param {string[]|'*'} [options.allowedShapes='*']
   * @param {string} [options.baseClass='fw-input']
   */
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-input');

    this._allowedShapes = options.allowedShapes ?? '*';
    const explicitShape = typeof shapeName === 'string' ? shapeName.trim().toLowerCase() : '';
    const attrShape =
      typeof attributes?.shape?.type === 'string' ? attributes.shape.type.trim().toLowerCase() : '';
    this._requestedShapeName = explicitShape || attrShape || 'rectangle';

    this._shape = null;
    this._shapeInitError = null;
    this._resizeObserver = null;
    this._rafId = null;
    this._interactionState = 'default';

    this._mountShape(this._requestedShapeName, 'ShapedInput');
    this._setupResizeObserver();
  }

  _mountShape(shapeName, source = 'ShapedInput') {
    return mountShapeOnHost(this, shapeName, { source, classPrefix: 'fw-input' });
  }

  validateAndRender() {
    if (this._typeError) return this._typeError;
    if (this._shapeInitError) return this._shapeInitError;

    const validationErr = validateShapeHostAttributes(this.attributes, 'ShapedInput');
    if (validationErr) return validationErr;

    this.processDimensions();
    this.processShape();
    this.processFill();
    this.processStroke();
    this.processShadow();
    this.render();

    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(() => {
        if (!this._destroyed) this._renderShapeSurface();
      });
    }
    return null;
  }

  processShape(override) {
    const incoming = override !== undefined ? override : this.attributes.shape;
    if (!incoming) return;

    if (typeof incoming === 'string') {
      this._mountShape(incoming, 'Input.setShape');
      this._shape?.processStroke(this._rawStroke ?? this.attributes.stroke);
      return;
    }

    if (typeof incoming === 'object') {
      const { type: shapeType, ...restShape } = incoming;
      if (Object.keys(restShape).length > 0) {
        this._rawShape = { ...(this._rawShape || {}), ...restShape };
      }
      if (typeof shapeType === 'string' && shapeType.trim()) {
        const nextType = shapeType.trim().toLowerCase();
        if (!this._shape || this._shape.constructor.shapeName !== nextType) {
          if (this._mountShape(nextType, 'Input.setShape')) {
            this._shape.processStroke(this._rawStroke ?? this.attributes.stroke);
          }
        }
      }
      if (this._shape) this._shape.processShape(restShape);
    }
  }

  processFill(override) {
    const incoming = override !== undefined ? override : this.attributes.fill;
    if (this._shape) this._shape.processFill(incoming);
  }

  processStroke(override) {
    const normalizeRaw = (v) =>
      typeof v?.toConfig === 'function'
        ? v.toConfig()
        : typeof v === 'string'
          ? { type: v.trim().toLowerCase() }
          : v;
    const incoming = override !== undefined ? override : this.attributes.stroke;
    if (override !== undefined) {
      this._rawStroke = { ...(this._rawStroke || {}), ...(normalizeRaw(incoming) || {}) };
    } else if (this.attributes.stroke) {
      this._rawStroke = { ...normalizeRaw(this.attributes.stroke) };
    }
    if (this._shape) {
      if (!incoming && !this._rawStroke) {
        this._shape.processStroke({ colors: 'transparent', widths: 0 });
      } else {
        this._shape.processStroke(incoming);
      }
    }
  }

  processShadow(override) {
    const incoming = override !== undefined ? override : this.attributes.shadow;
    if (this._shape) this._shape.processShadow(incoming);
  }

  _onInteractionStateChange(state) {
    super._onInteractionStateChange(state);
    this._interactionState = state;
    this._renderShapeSurface();
  }

  _onPointerMove(normX, normY) {
    if (this._shape) this._shape.updateSpotlight(normX, normY);
  }

  render() {
    super.render();
    this._renderShapeSurface();
  }

  _renderShapeSurface() {
    if (!this._shape || !this._contentWrap || this._isRenderingSurface) return;
    this._isRenderingSurface = true;
    try {
      const padTop = parseFloat(this._contentWrap.style.paddingTop) || 0;
      const padRight = parseFloat(this._contentWrap.style.paddingRight) || 0;
      const padBottom = parseFloat(this._contentWrap.style.paddingBottom) || 0;
      const padLeft = parseFloat(this._contentWrap.style.paddingLeft) || 0;

      const rect = this._contentWrap.getBoundingClientRect?.() || { width: 0, height: 0 };
      const rawW = rect.width || this._contentWrap.scrollWidth || 0;
      const rawH = rect.height || this._contentWrap.scrollHeight || 0;

      let { w, h } = resolveShapeHostSize({
        element: this.element,
        shape: this._shape,
        dimensions: this._dimensions,
        measuredContent: {
          width: Math.max(0, rawW - padLeft - padRight),
          height: Math.max(0, rawH - padTop - padBottom),
        },
        minWidth: 44,
        minHeight: 36,
        baseAutoWidth: 220,
        baseAutoHeight: 44,
        padX: 28,
        padY: 16,
      });

      if (this.element.parentElement) {
        const parentRect = this.element.parentElement.getBoundingClientRect?.();
        if (parentRect && parentRect.width > 0) {
          const pcs = typeof getComputedStyle === 'function' ? getComputedStyle(this.element.parentElement) : null;
          const pPadL = pcs ? parseFloat(pcs.paddingLeft) || 0 : 0;
          const pPadR = pcs ? parseFloat(pcs.paddingRight) || 0 : 0;
          const availW = Math.floor(parentRect.width - pPadL - pPadR);
          if (availW > 0 && w > availW) {
            w = Math.max(44, Math.min(w, availW));
            this.element.style.width = `${w}px`;
            if (this._shape.getAspectPolicy?.() === '1:1') {
              h = w;
              this.element.style.height = `${h}px`;
            }
          }
        }
      }

      if (
        this._lastSurfaceW === w &&
        this._lastSurfaceH === h &&
        this._lastSurfaceState === this._interactionState
      ) {
        return;
      }
      this._lastSurfaceW = w;
      this._lastSurfaceH = h;
      this._lastSurfaceState = this._interactionState;

      const safe = this._shape.getSafePadding(w, h);
      this._contentWrap.style.padding = `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px`;
      this._contentWrap.style.width = '100%';
      this._contentWrap.style.height = '100%';
      this._contentWrap.style.boxSizing = 'border-box';

      const innerW = Math.max(1, w - safe.left - safe.right);
      const innerH = Math.max(1, h - safe.top - safe.bottom);
      const innerMax = {
        maxWidth: this._dimensions.width !== 'auto' ? innerW : Infinity,
        maxHeight: this._dimensions.height !== 'auto' ? innerH : Infinity,
      };
      if (this.attributes?.fitToContainer && this._fieldEl) {
        const minFs = Number.isFinite(this.attributes.minFontSize) ? this.attributes.minFontSize : 10;
        const baseFs = parseFloat(this._typography?.fontSize) || 14;
        const scaledFs = Math.max(minFs, Math.min(baseFs, Math.round(innerH * 0.48)));
        this._fieldEl.style.fontSize = `${scaledFs}px`;
      }
      this.fitTextContent(innerMax, { container: this._contentWrap });
      this._shape.render(w, h, this._interactionState);
    } finally {
      this._isRenderingSurface = false;
    }
  }

  _setupResizeObserver() {
    if (typeof ResizeObserver === 'undefined') return;
    this._resizeObserver = new ResizeObserver(() => {
      if (!this._destroyed) this._renderShapeSurface();
    });
    this._resizeObserver.observe(this.element);
  }

  destroy() {
    if (this._rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._shape) {
      this._shape.destroy();
      this._shape = null;
    }
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      setShape: (shape) => {
        this.processShape(shape);
        this._renderShapeSurface();
      },
      setFill: (fill) => {
        this.processFill(fill);
        this._renderShapeSurface();
      },
      setStroke: (stroke) => {
        this.processStroke(stroke);
        this._renderShapeSurface();
      },
      setShadow: (shadow) => {
        this.processShadow(shadow);
        this._renderShapeSurface();
      },
      setDimensions: (dims) => {
        this.processDimensions(dims);
        this._renderShapeSurface();
      },
    };
  }
}

export { ShapedInput };
