import { Card } from './Card.js';
import {
  validateShapeHostAttributes,
  resolveShapeHostSize,
  mountShapeOnHost,
} from '../Core/ShapeHost.js';

/**
 * Unified shape-mounted Card class composing any registered Shape from ShapeRegistry
 * (including `paper`, `oil`, `3d-square`, `cloud`, `halfbox`, and all built-in shapes)
 * with Card's 5-point slots, layouts, nested HTML/component support, and Button API parity.
 */
class ShapedCard extends Card {
  /**
   * @param {object} [attributes={}]
   * @param {string} [shapeName='rectangle']
   * @param {object} [options={}]
   * @param {string[]|'*'} [options.allowedShapes='*']
   * @param {string} [options.baseClass='fw-card']
   */
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-card');

    this._allowedShapes = options.allowedShapes ?? '*';
    const explicitShape = typeof shapeName === 'string' ? shapeName.trim().toLowerCase() : '';
    const attrShape =
      typeof attributes?.shape?.type === 'string' ? attributes.shape.type.trim().toLowerCase() : '';
    this._requestedShapeName = explicitShape || attrShape || 'rectangle';

    this._shape = null;
    this._shapeInitError = null;
    this._rafId = null;
    this._resizeObserver = null;
    this._interactionState = 'default';

    this._dimensions = { width: 'auto', height: 'auto' };
    this._states =
      attributes.states && typeof attributes.states === 'object' ? attributes.states : {};

    this._mountShape(this._requestedShapeName, 'ShapedCard');
    this._setupResizeObserver();
  }

  _mountShape(shapeName, source = 'ShapedCard') {
    return mountShapeOnHost(this, shapeName, { source, classPrefix: 'fw-card' });
  }

  validateAndRender() {
    if (this._shapeInitError) return this._shapeInitError;
    if (this._contentError) return this._contentError;

    const source = this.constructor.name || 'ShapedCard';
    const validationErr = validateShapeHostAttributes(this.attributes, source);
    if (validationErr) return validationErr;

    this.processDimensions();
    this.processShape();
    this.processFill();
    this.processStroke();
    this.processShadow();
    this.render();

    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(() => {
        if (!this._destroyed) this.render();
      });
    }
    return null;
  }

  processDimensions(override) {
    const incoming = override !== undefined ? override : this.attributes.dimensions;
    if (incoming && typeof incoming === 'object') {
      if (incoming.width !== undefined) this._dimensions.width = incoming.width;
      if (incoming.height !== undefined) this._dimensions.height = incoming.height;
    }
  }

  processShape(override) {
    const incoming = override !== undefined ? override : this.attributes.shape;
    if (!incoming) return;

    if (typeof incoming === 'string') {
      const ok = this._mountShape(incoming, 'Card.setShape');
      if (!ok && this._shapeInitError && typeof console !== 'undefined') {
        console.error(this._shapeInitError.message);
        this._shapeInitError = null;
      } else if (ok) {
        this._shape.processStroke(this._rawStroke ?? this.attributes.stroke);
      }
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
          const ok = this._mountShape(nextType, 'Card.setShape');
          if (!ok && this._shapeInitError && typeof console !== 'undefined') {
            console.error(this._shapeInitError.message);
            this._shapeInitError = null;
          } else if (ok) {
            this._shape.processStroke(this._rawStroke ?? this.attributes.stroke);
          }
        }
      }
      if (this._shape) {
        this._shape.processShape(restShape);
      }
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
    this._interactionState = state;
    this.element.classList.toggle('fw-card--hovered', state === 'hover');
    this.render();
  }

  _onPointerMove(normX, normY) {
    if (this._shape) this._shape.updateSpotlight(normX, normY);
  }

  _resolveNumericSize() {
    const measured = this.getNestedContentSize(this._contentWrap, 8);
    if (this._contentWrap && this._contentWrap.scrollHeight > 0) {
      const padTop = parseFloat(this._contentWrap.style.paddingTop) || 0;
      const padBottom = parseFloat(this._contentWrap.style.paddingBottom) || 0;
      const actualH = Math.max(0, this._contentWrap.scrollHeight - padTop - padBottom);
      if (actualH > measured.height) {
        measured.height = actualH;
      }
    }
    return resolveShapeHostSize({
      element: this.element,
      shape: this._shape,
      dimensions: this._dimensions,
      measuredContent: measured,
      minWidth: 44,
      minHeight: 44,
      baseAutoWidth: 200,
      baseAutoHeight: 120,
      padX: 48,
      padY: 40,
    });
  }

  render() {
    if (this._destroyed || !this._shape) return;
    if (this._dimensions.width === 'auto' || this._dimensions.height === 'auto') {
      this.renderNestedShapes(null);
    }
    const { w, h } = this._resolveNumericSize();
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
    this.renderNestedShapes(innerMax);
    this.fitTextContent(innerMax, { container: this._contentWrap });

    for (const child of this._ownedChildRefs) {
      if (child && typeof child.render === 'function') {
        child.render();
      }
    }

    this._shape.render(w, h, {
      interactionState: this._interactionState,
      isPressed: this._isPressed,
      states: this._states,
    });
  }

  _setupResizeObserver() {
    if (typeof ResizeObserver === 'undefined') return;
    this._resizeObserver = new ResizeObserver(() => {
      if (!this._destroyed) this.render();
    });
    this._resizeObserver.observe(this.element);
  }

  setFill(fillUpdate) {
    this.processFill(fillUpdate);
    this.render();
  }

  setStroke(strokeUpdate) {
    this.processStroke(strokeUpdate);
    this.render();
  }

  setShadow(shadowUpdate) {
    this.processShadow(shadowUpdate);
    this.render();
  }

  setShape(shapeUpdate) {
    this.processShape(shapeUpdate);
    this.render();
  }

  setDimensions(dimUpdate) {
    this.processDimensions(dimUpdate);
    this.render();
  }

  destroy() {
    if (this._destroyed) return;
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
      setFill: (fill) => this.setFill(fill),
      setStroke: (stroke) => this.setStroke(stroke),
      setShadow: (shadow) => this.setShadow(shadow),
      setShape: (shape) => this.setShape(shape),
      setDimensions: (dimensions) => this.setDimensions(dimensions),
      getShapeMode: () => this._shape?.getRenderMode() ?? null,
    };
  }
}

export { ShapedCard };
