import { Nav } from './Nav.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/** Shape-backed <nav> component. */
class ShapedNav extends Nav {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-nav', { wrapContent: true, shaped: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = { minWidth: 120, minHeight: 44, baseAutoWidth: 320, baseAutoHeight: 56, padX: 24, padY: 16 };
    initShapeHost(this, shapeName, 'fw-nav', 'ShapedNav');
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

export { ShapedNav };
