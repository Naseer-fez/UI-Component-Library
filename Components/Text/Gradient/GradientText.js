import { Text } from '../Text.js';

const DEFAULT_GRADIENT_FILL = {
  angle: 90,
  stops: [
    { color: '#38bdf8', offset: '0%' },
    { color: '#818cf8', offset: '50%' },
    { color: '#ec4899', offset: '100%' },
  ],
};

/**
 * Gradient Text variant using CSS background-clip: text.
 */
class GradientText extends Text {
  /**
   * @param {object} [attributes={}]
   */
  constructor(attributes = {}) {
    super(attributes, 'fw-text');
    this._variantClass = 'fw-text--gradient';
    this._applyClasses();
  }

  /** @override */
  processFill(override) {
    const merged =
      override === undefined
        ? DEFAULT_GRADIENT_FILL
        : typeof override === 'string'
          ? { color: override }
          : { ...DEFAULT_GRADIENT_FILL, ...override };
    super.processFill(merged);
  }

  /** @override */
  render() {
    super.render();
  }
}

export { GradientText };
