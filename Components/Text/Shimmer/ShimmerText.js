import { Text, prefersReducedMotion } from '../Text.js';

const DEFAULT_SHIMMER_FILL = {
  angle: 110,
  stops: [
    { color: '#64748b', offset: '0%' },
    { color: '#64748b', offset: '40%' },
    { color: '#ffffff', offset: '50%' },
    { color: '#64748b', offset: '60%' },
    { color: '#64748b', offset: '100%' },
  ],
};

/**
 * Shimmer Text variant with animated light-sweep across gradient-clipped text.
 */
class ShimmerText extends Text {
  /**
   * @param {object} [attributes={}]
   */
  constructor(attributes = {}) {
    super(attributes, 'fw-text');
    this._variantClass = 'fw-text--shimmer';
    this._applyClasses();
  }

  /** @override */
  processFill(override) {
    const merged =
      override === undefined
        ? DEFAULT_SHIMMER_FILL
        : typeof override === 'string'
          ? {
              angle: 110,
              stops: [
                { color: override, offset: '0%' },
                { color: override, offset: '40%' },
                { color: '#ffffff', offset: '50%' },
                { color: override, offset: '60%' },
                { color: override, offset: '100%' },
              ],
            }
          : { ...DEFAULT_SHIMMER_FILL, ...override };
    super.processFill(merged);
    // Keep fw-text--shimmer active even though processFill adds fw-text--gradient
    this.element.style.backgroundSize = '220% 100%';
  }

  /** @override */
  processBehaviour(override) {
    super.processBehaviour(override);
    const b = this._behaviour;
    if (Number.isFinite(b.shimmerDuration) && b.shimmerDuration > 0) {
      this.element.style.setProperty('--fw-text-shimmer-duration', `${b.shimmerDuration}ms`);
    }
    if (prefersReducedMotion(b.reducedMotion)) {
      this.element.style.animation = 'none';
    } else {
      this.element.style.animation = '';
    }
  }

  /** @override */
  render() {
    super.render();
  }
}

export { ShimmerText };
