import { Main } from './Main.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/** Shape-backed <main> component. */
class ShapedMain extends Main {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-main', { wrapContent: true, shaped: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = { minWidth: 160, minHeight: 80, baseAutoWidth: 480, baseAutoHeight: 160, padX: 28, padY: 20 };
    initShapeHost(this, shapeName, 'fw-main', 'ShapedMain');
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

export { ShapedMain };
