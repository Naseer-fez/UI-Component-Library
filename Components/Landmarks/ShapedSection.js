import { Section } from './Section.js';
import {
  initShapeHost,
  validateAndRenderShapeHost,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
} from '../FormControls/FormShapeHelper.js';

/** Shape-backed <section> component. */
class ShapedSection extends Section {
  constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
    super(attributes, options.baseClass || 'fw-section', { wrapContent: true, shaped: true });
    this._allowedShapes = options.allowedShapes ?? '*';
    this._shapeSizeDefaults = { minWidth: 160, minHeight: 80, baseAutoWidth: 400, baseAutoHeight: 120, padX: 28, padY: 20 };
    initShapeHost(this, shapeName, 'fw-section', 'ShapedSection');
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

export { ShapedSection };
