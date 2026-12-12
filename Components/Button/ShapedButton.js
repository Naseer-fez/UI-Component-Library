import { Button } from './Button.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';
import { ShapeRegistry } from '../Shapes/ShapeRegistry.js';

/**
 * Unified shape-mounted Button class composing any registered Shape from ShapeRegistry
 * with Button's interactive behaviour, text/icon/badge slots, safe content padding,
 * 1:1 aspect-ratio enforcement, and live setters.
 */
class ShapedButton extends Button {
  /**
   * @param {object} [attributes={}]
   * @param {string} [shapeName='rectangle']
   * @param {object} [options={}]
   * @param {string[]|'*'} [options.allowedShapes='*']
   * @param {string} [options.baseClass='fw-btn']
   */
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-btn');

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

    this._mountShape(this._requestedShapeName, 'ShapedButton');
    this._setupResizeObserver();
  }

  /**
   * Resolves and mounts a Shape instance from ShapeRegistry onto this button.
   * @param {string} shapeName
   * @param {string} [source='ShapedButton']
   * @returns {boolean}
   */
  _mountShape(shapeName, source = 'ShapedButton') {
    const { ShapeClass, error } = ShapeRegistry.resolve(shapeName, this._allowedShapes, source);
    if (error) {
      this._shapeInitError = error;
      return false;
    }

    const prevShape = this._shape;
    const prevState = prevShape
      ? {
          fill: { ...prevShape._state.fill },
          shadow: { ...prevShape._state.shadow },
        }
      : null;

    if (prevShape) {
      prevShape.destroy();
    }

    const nextShape = new ShapeClass({ classPrefix: 'fw-btn' });
    nextShape.mount(this.element, {
      insertBefore: this._rippleHost,
      contentEl: this._contentWrap,
      rippleHostEl: this._rippleHost,
    });

    if (prevState) {
      nextShape._state.fill = { ...prevState.fill };
      nextShape._state.shadow = { ...prevState.shadow };
    }
    if (this._rawShape) {
      nextShape.processShape(this._rawShape);
    }

    this._shape = nextShape;
    this._shapeInitError = null;

    const resolvedKey = ShapeClass.shapeName || shapeName;
    this._variantClass = `fw-btn--${resolvedKey} fw-btn--shaped`;
    this._applyClasses();
    return true;
  }

  /**
   * Validates nested attribute values and runs all processors + initial render.
   * @returns {{ success: false, element: null, message: string } | null}
   */
  validateAndRender() {
    if (this._shapeInitError) {
      return this._shapeInitError;
    }
    if (this._contentError) {
      return this._contentError;
    }

    const a = this.attributes;
    const source = this.constructor.name || 'ShapedButton';

    if (a.dimensions) {
      for (const axis of ['width', 'height']) {
        const val = a.dimensions[axis];
        if (val !== undefined && val !== 'auto') {
          if (typeof val === 'number' && (!Number.isFinite(val) || val < 0)) {
            return ErrorHandler.fail(
              source,
              `dimensions.${axis} must be a non-negative finite number.`
            );
          }
          if (typeof val !== 'number' && typeof val !== 'string') {
            return ErrorHandler.fail(
              source,
              `dimensions.${axis} must be 'auto', a number, or a CSS size string.`
            );
          }
        }
      }
    }

    if (a.stroke) {
      if (
        a.stroke.colors !== undefined &&
        typeof a.stroke.colors !== 'string' &&
        !Array.isArray(a.stroke.colors)
      ) {
        return ErrorHandler.fail(
          source,
          'stroke.colors must be a color string or an array of color strings.'
        );
      }
      if (
        a.stroke.widths !== undefined &&
        typeof a.stroke.widths !== 'number' &&
        !Array.isArray(a.stroke.widths)
      ) {
        return ErrorHandler.fail(
          source,
          'stroke.widths must be a number or an array of numbers.'
        );
      }
    }

    if (
      a.fill &&
      typeof a.fill === 'object' &&
      a.fill.stops !== undefined &&
      !Array.isArray(a.fill.stops)
    ) {
      return ErrorHandler.fail(source, 'fill.stops must be an array of gradient stop objects.');
    }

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
      const ok = this._mountShape(incoming, 'Button.setShape');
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
          const ok = this._mountShape(nextType, 'Button.setShape');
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
    const incoming = override !== undefined ? override : this.attributes.stroke;
    if (override !== undefined) {
      this._rawStroke = { ...(this._rawStroke || {}), ...(incoming || {}) };
    } else if (this.attributes.stroke) {
      this._rawStroke = { ...this.attributes.stroke };
    }
    if (this._shape) this._shape.processStroke(incoming);
  }

  processShadow(override) {
    const incoming = override !== undefined ? override : this.attributes.shadow;
    if (this._shape) this._shape.processShadow(incoming);
  }

  _onInteractionStateChange(state) {
    this._interactionState = state;
    this.element.classList.toggle('fw-btn--hovered', state === 'hover');
    this.render();
  }

  _onPointerMove(normX, normY) {
    if (this._shape) this._shape.updateSpotlight(normX, normY);
  }

  _resolveNumericSize() {
    const { width, height } = this._dimensions;
    const measured = this.getNestedContentSize(this._contentWrap, 6);
    const contentW = measured.width;
    const contentH = measured.height;
    const isSquarePolicy = this._shape?.getAspectPolicy() === '1:1';

    let baseAutoW = Math.max(120, contentW + 40);
    let baseAutoH = Math.max(56, contentH + 34);
    for (let pass = 0; pass < 3; pass++) {
      const s = this._shape.getSafePadding(baseAutoW, baseAutoH);
      baseAutoW = Math.max(120, contentW + s.left + s.right);
      baseAutoH = Math.max(56, contentH + s.top + s.bottom);
    }

    let w;
    if (width === 'auto') {
      w = baseAutoW;
    } else if (typeof width === 'number') {
      w = Math.max(44, width);
    } else {
      this.element.style.width = width;
      const measured =
        this.element.getBoundingClientRect?.().width || this.element.offsetWidth || baseAutoW;
      w = Math.max(44, measured);
    }

    let h;
    if (height === 'auto') {
      h = baseAutoH;
    } else if (typeof height === 'number') {
      h = Math.max(44, height);
    } else {
      this.element.style.height = height;
      const measured =
        this.element.getBoundingClientRect?.().height || this.element.offsetHeight || baseAutoH;
      h = Math.max(44, measured);
    }

    if (isSquarePolicy) {
      let side;
      if (width === 'auto' && height === 'auto') {
        side = Math.max(w, h);
      } else if (width !== 'auto' && height === 'auto') {
        side = w;
      } else if (height !== 'auto' && width === 'auto') {
        side = h;
      } else {
        side = Math.max(w, h);
      }
      w = side;
      h = side;
      this.element.style.width = `${w}px`;
      this.element.style.height = `${h}px`;
    } else {
      if (width === 'auto' || typeof width === 'number') {
        this.element.style.width = `${w}px`;
      }
      if (height === 'auto' || typeof height === 'number') {
        this.element.style.height = `${h}px`;
      }
    }

    return { w, h };
  }

  /**
   * Renders the mounted Shape and applies safe content padding in place.
   */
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

  setText(text) {
    super.setText(text);
    this.render();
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

export { ShapedButton };
