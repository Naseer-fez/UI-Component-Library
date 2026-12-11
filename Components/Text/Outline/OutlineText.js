import { Text } from '../Text.js';

const DEFAULT_OUTLINE_STROKE = {
  width: 1.5,
  color: '#38bdf8',
  mode: 'stroke',
};

/**
 * Outline Text variant using -webkit-text-stroke and/or layered text-shadow fallback.
 */
class OutlineText extends Text {
  /**
   * @param {object} [attributes={}]
   */
  constructor(attributes = {}) {
    super(attributes, 'fw-text');
    this._variantClass = 'fw-text--outline';
    this._applyClasses();
  }

  /** @override */
  processFill(override) {
    super.processFill(override === undefined ? { color: 'transparent' } : override);
  }

  /** @override */
  processStroke(override) {
    const merged =
      override && typeof override === 'object'
        ? { ...DEFAULT_OUTLINE_STROKE, ...override }
        : DEFAULT_OUTLINE_STROKE;
    super.processStroke(merged);
  }

  /** @override */
  render() {
    super.render();
  }
}

export { OutlineText };
