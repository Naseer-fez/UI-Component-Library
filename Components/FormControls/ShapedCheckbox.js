import { Checkbox } from './Checkbox.js';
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
 * Shape-backed Checkbox class composing any registered Shape from ShapeRegistry
 * onto Checkbox's wrapper, positioning the checkbox control(s) inside the shape's
 * safe content zone (`getSafePadding`).
 */
class ShapedCheckbox extends Checkbox {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-checkbox');
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 44,
      minHeight: 44,
      baseAutoWidth: 180,
      baseAutoHeight: 48,
      padX: 24,
      padY: 16,
    };
    initShapeHost(this, shapeName, 'fw-checkbox', 'ShapedCheckbox');
  }

  validateAndRender() {
    return validateAndRenderShapeHost(this, () => (this._choiceError ? this._choiceError : null));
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

export { ShapedCheckbox };
