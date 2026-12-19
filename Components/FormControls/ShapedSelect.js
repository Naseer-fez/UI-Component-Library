import { Select } from './Select.js';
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
 * Shape-backed Select class composing any registered Shape from ShapeRegistry
 * onto Select's wrapper, positioning the classic HTML <select> inside the
 * shape's safe content zone (`getSafePadding`) while preserving native dropdowns.
 */
class ShapedSelect extends Select {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-select');
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 64,
      minHeight: 36,
      baseAutoWidth: 220,
      baseAutoHeight: 44,
      padX: 28,
      padY: 16,
    };
    initShapeHost(this, shapeName, 'fw-select', 'ShapedSelect');
  }

  validateAndRender() {
    return validateAndRenderShapeHost(this, () => (this._selectError ? this._selectError : null));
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

export { ShapedSelect };
