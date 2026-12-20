import { Canvas } from './Canvas.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/**
 * Shape-backed Canvas component hosting <canvas> inside a Shape container.
 */
class ShapedCanvas extends Canvas {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-canvas', { wrapHost: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 64,
      minHeight: 64,
      baseAutoWidth: 300,
      baseAutoHeight: 150,
      padX: 16,
      padY: 16,
    };
    initShapeHost(this, shapeName, 'fw-canvas', 'ShapedCanvas');
  }

  validateAndRender() {
    return validateAndRenderShapeHost(this, () => super.validateAndRender());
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
    const ref = {
      ...super.getReference(),
      ...getShapeHostReference(this),
    };
    this._activeRef = ref;
    return ref;
  }
}

export { ShapedCanvas };
