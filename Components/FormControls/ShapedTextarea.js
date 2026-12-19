import { Textarea } from './Textarea.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  processHostShape,
  processHostFill,
  processHostStroke,
  processHostShadow,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from './FormShapeHelper.js';

/**
 * Shape-backed Textarea class composing any registered Shape from ShapeRegistry
 * onto Textarea's wrapper, positioning the native <textarea> inside the shape's
 * safe content zone (`getSafePadding`) and forwarding hover/focus/click states.
 */
class ShapedTextarea extends Textarea {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-textarea');
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 80,
      minHeight: 64,
      baseAutoWidth: 260,
      baseAutoHeight: 110,
      padX: 28,
      padY: 20,
    };
    initShapeHost(this, shapeName, 'fw-textarea', 'ShapedTextarea');
  }

  validateAndRender() {
    return validateAndRenderShapeHost(this, () => (this._textareaError ? this._textareaError : null));
  }

  processShape(override) {
    processHostShape(this, override);
  }

  processFill(override) {
    processHostFill(this, override);
  }

  processStroke(override) {
    processHostStroke(this, override);
  }

  processShadow(override) {
    processHostShadow(this, override);
  }

  _onInteractionStateChange(state) {
    super._onInteractionStateChange(state);
    this._interactionState = state;
    renderShapeHostSurface(this, this._shapeSizeDefaults);
  }

  _onPointerMove(normX, normY) {
    if (this._shape) this._shape.updateSpotlight(normX, normY);
  }

  _onContainerResize() {
    renderShapeHostSurface(this, this._shapeSizeDefaults);
  }

  render() {
    super.render();
    renderShapeHostSurface(this, this._shapeSizeDefaults);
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

export { ShapedTextarea };
