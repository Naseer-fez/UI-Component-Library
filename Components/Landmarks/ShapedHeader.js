import { Header } from './Header.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/** Shape-backed <header> component. */
class ShapedHeader extends Header {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-header', { wrapContent: true, shaped: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = { minWidth: 160, minHeight: 48, baseAutoWidth: 400, baseAutoHeight: 72, padX: 28, padY: 18 };
    initShapeHost(this, shapeName, 'fw-header', 'ShapedHeader');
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

export { ShapedHeader };
