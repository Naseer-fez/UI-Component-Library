import { Text } from '../Text.js';

/**
 * Default solid Text variant.
 */
class DefaultText extends Text {
  /**
   * @param {object} [attributes={}]
   */
  constructor(attributes = {}) {
    super(attributes, 'fw-text');
    this._variantClass = 'fw-text--default';
    this._applyClasses();
  }
}

export { DefaultText };
