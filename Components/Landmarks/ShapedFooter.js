import { Footer } from './Footer.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/** Shape-backed <footer> component. */
class ShapedFooter extends Footer {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-footer', { wrapContent: true, shaped: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = { minWidth: 160, minHeight: 48, baseAutoWidth: 400, baseAutoHeight: 64, padX: 28, padY: 16 };
    initShapeHost(this, shapeName, 'fw-footer', 'ShapedFooter');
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
    const ref = { ...super.getReference(), ...getShapeHostReference(this) };
    this._activeRef = ref;
    return ref;
  }
}

export { ShapedFooter };
