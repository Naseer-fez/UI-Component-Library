import { ShapedButton } from '../ShapedButton.js';
import { buildPizzaGeometry } from '../../Shapes/CurvedShape.js';

/**
 * PizzaButton variant extending ShapedButton pre-bound to PizzaShape.
 * Preserves full backwards compatibility with `.fw-btn--pizza` and `buildGeometry`.
 */
class PizzaButton extends ShapedButton {
  /**
   * @param {object} [attributes={}]
   */
  constructor(attributes = {}) {
    super(attributes, 'pizza', { baseClass: 'fw-btn' });
  }
}

export { PizzaButton, buildPizzaGeometry as buildGeometry };
