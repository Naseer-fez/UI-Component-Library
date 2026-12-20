import { Audio } from './Audio.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/**
 * Shape-backed Audio component hosting <audio> inside a Shape container.
 */
class ShapedAudio extends Audio {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-audio', { wrapHost: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = {
      minWidth: 120,
      minHeight: 44,
      baseAutoWidth: 300,
      baseAutoHeight: 54,
      padX: 20,
      padY: 12,
    };
    initShapeHost(this, shapeName, 'fw-audio', 'ShapedAudio');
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

export { ShapedAudio };
