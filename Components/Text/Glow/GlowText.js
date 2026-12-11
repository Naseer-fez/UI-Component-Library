import { Text } from '../Text.js';

const DEFAULT_GLOW_SHADOW = [
  { x: 0, y: 0, blur: 8, color: 'rgba(56, 189, 248, 0.8)' },
  { x: 0, y: 0, blur: 20, color: 'rgba(56, 189, 248, 0.45)' },
];

/**
 * Glow Text variant using multi-layer CSS text-shadow.
 */
class GlowText extends Text {
  /**
   * @param {object} [attributes={}]
   */
  constructor(attributes = {}) {
    super(attributes, 'fw-text');
    this._variantClass = 'fw-text--glow';
    this._applyClasses();
  }

  /** @override */
  processShadow(override) {
    super.processShadow(override === undefined ? DEFAULT_GLOW_SHADOW : override);
  }

  /** @override */
  render() {
    super.render();
  }
}

export { GlowText };
