import { Table } from './Table.js';
import {
  validateShapeHostAttributes,
  resolveShapeHostSize,
  mountShapeOnHost,
} from '../Core/ShapeHost.js';

/**
 * Shape-backed Table class composing any registered Shape from ShapeRegistry
 * onto the Table container (skipped for adopted native <table> elements whose
 * HTML content model disallows <svg> children).
 */
class ShapedTable extends Table {
  /**
   * @param {object} [attributes={}]
   * @param {string} [shapeName='rectangle']
   * @param {object} [options={}]
   * @param {string[]|'*'} [options.allowedShapes='*']
   * @param {string} [options.baseClass='fw-table']
   */
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-table');

    this._allowedShapes = options.allowedShapes ?? '*';
    const explicitShape = typeof shapeName === 'string' ? shapeName.trim().toLowerCase() : '';
    const attrShape =
      typeof attributes?.shape?.type === 'string' ? attributes.shape.type.trim().toLowerCase() : '';
    this._requestedShapeName = explicitShape || attrShape || 'rectangle';

    this._shape = null;
    this._shapeInitError = null;
    this._resizeObserver = null;
    this._rafId = null;

    if (!this._isNativeTable) {
      this._mountShape(this._requestedShapeName, 'ShapedTable');
      this._setupResizeObserver();
    }
  }

  _mountShape(shapeName, source = 'ShapedTable') {
    return mountShapeOnHost(this, shapeName, { source, classPrefix: 'fw-table' });
  }

  validateAndRender() {
    if (this._initError) return this._initError;
    if (this._shapeInitError) return this._shapeInitError;

    const validationErr = validateShapeHostAttributes(this.attributes, 'ShapedTable');
    if (validationErr) return validationErr;

    const baseErr = super.validateAndRender();
    if (baseErr) return baseErr;

    this.processShape();
    this.processFill();
    this.processStroke();
    this.processShadow();
    this._renderShapeSurface();

    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(() => {
        if (!this._destroyed) this._renderShapeSurface();
      });
    }
    return null;
  }

  processShape(override) {
    if (this._isNativeTable) return;
    const incoming = override !== undefined ? override : this.attributes.shape;
    if (!incoming) return;

    if (typeof incoming === 'string') {
      this._mountShape(incoming, 'Table.setShape');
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
          if (this._mountShape(nextType, 'Table.setShape')) {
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

  render() {
    super.render();
    this._renderShapeSurface();
  }

  _renderShapeSurface() {
    if (this._isNativeTable || !this._shape || !this._contentWrap || this._isRenderingSurface) return;
    this._isRenderingSurface = true;
    try {
      const innerEl = this._gridEl || this._contentWrap;
      const rect = innerEl.getBoundingClientRect?.() || { width: 0, height: 0 };
      const captionH =
        this._captionEl && this._captionEl.style.display !== 'none'
          ? this._captionEl.getBoundingClientRect?.().height || this._captionEl.offsetHeight || 0
          : 0;

      const { w, h } = resolveShapeHostSize({
        element: this.element,
        shape: this._shape,
        dimensions: this._dimensions,
        measuredContent: {
          width: rect.width || innerEl.scrollWidth || 0,
          height: (rect.height || innerEl.scrollHeight || 0) + captionH,
        },
        minWidth: 64,
        minHeight: 44,
        baseAutoWidth: 260,
        baseAutoHeight: 120,
        padX: 24,
        padY: 20,
      });

      if (this._lastSurfaceW === w && this._lastSurfaceH === h) {
        return;
      }
      this._lastSurfaceW = w;
      this._lastSurfaceH = h;

      const safe = this._shape.getSafePadding(w, h);
      this._contentWrap.style.padding = `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px`;
      const innerMax = {
        maxWidth:
          this._dimensions.width !== 'auto'
            ? Math.max(1, w - safe.left - safe.right)
            : Infinity,
        maxHeight:
          this._dimensions.height !== 'auto'
            ? Math.max(1, h - safe.top - safe.bottom)
            : Infinity,
      };
      this.fitTextContent(innerMax, { container: this._contentWrap });
      this._shape.render(w, h, 'default');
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

export { ShapedTable };
