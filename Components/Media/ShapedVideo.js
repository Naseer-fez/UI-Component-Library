import { Video } from './Video.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/**
 * Shape-backed Video component hosting <video> inside a Shape container
 * with automatic ResizeObserver sizing and live setters.
 */
class ShapedVideo extends Video {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-video', { wrapHost: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 120,
      minHeight: 80,
      baseAutoWidth: 320,
      baseAutoHeight: 180,
      padX: 16,
      padY: 16,
    };
    initShapeHost(this, shapeName, 'fw-video', 'ShapedVideo');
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

export { ShapedVideo };
