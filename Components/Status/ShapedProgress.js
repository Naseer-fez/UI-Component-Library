import { Progress } from './Progress.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/**
 * Shape-backed Progress component hosting a semantic <progress> + visual bar
 * inside a Shape container with ResizeObserver sizing and live setters.
 */
class ShapedProgress extends Progress {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-progress', { wrapHost: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 100,
      minHeight: 28,
      baseAutoWidth: 240,
      baseAutoHeight: 36,
      padX: 24,
      padY: 12,
    };
    initShapeHost(this, shapeName, 'fw-progress', 'ShapedProgress');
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

export { ShapedProgress };
