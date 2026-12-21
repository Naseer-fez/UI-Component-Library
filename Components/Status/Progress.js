import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

/**
 * Raw HTML <progress> parent component supporting value/max getters & setters,
 * indeterminate state, existing <progress> adoption, and optional behaviour.
 */
class Progress extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-progress']
   * @param {object} [options={}]
   * @param {boolean} [options.wrapHost=false] - Used by ShapedProgress to wrap <progress> in a <div>.
   */
  constructor(attributes = {}, baseClass = 'fw-progress', options = {}) {
    const useHost = Boolean(options.wrapHost);
    super(attributes, useHost ? `${baseClass}-host` : baseClass, useHost ? 'div' : 'progress');

    this._isWrappedHost = useHost;
    this._variantClass = useHost ? 'fw-progress-host--shaped' : 'fw-progress--default';
    this._dimensions = { width: 'auto', height: 'auto' };
    this._behaviour = {
      ...DEFAULT_BEHAVIOUR,
      hoverPull: false,
      clickPress: false,
      hoverScale: 1.02,
    };
    this._rippleTimers = new Set();
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._isHovered = false;
    this._isClicking = false;
    this._activeZone = 'center';

    if (useHost) {
      this._contentWrap = document.createElement('div');
      this._contentWrap.className = 'fw-progress__content';
      this.element.appendChild(this._contentWrap);

      this._progressEl = document.createElement('progress');
      this._progressEl.className = 'fw-progress';
      this._contentWrap.appendChild(this._progressEl);

      this._trackEl = document.createElement('div');
      this._trackEl.className = 'fw-progress__track';
      this._barEl = document.createElement('div');
      this._barEl.className = 'fw-progress__bar';
      this._trackEl.appendChild(this._barEl);
      this._contentWrap.appendChild(this._trackEl);
    } else {
      this._progressEl = this.element;
      this._trackEl = null;
      this._barEl = null;
    }

    this.setMax(this.attributes.max !== undefined ? this.attributes.max : 1);
    if (this.attributes.value !== undefined) {
      this.setValue(this.attributes.value);
    } else {
      this._syncVisualBar();
    }

    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._applyClasses();

    if (this.attributes.behaviour) {
      bindInteractiveBehaviour(this, { rippleClass: 'fw-progress__ripple' });
    }
  }

  /** @returns {HTMLProgressElement} */
  getProgressElement() {
    return this._progressEl;
  }

  /** @returns {number} */
  getMax() {
    const raw = Number(this._progressEl.getAttribute('max'));
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }

  /** @param {number} [max=1] */
  setMax(max = 1) {
    const num = Number(max);
    if (!Number.isFinite(num) || num <= 0) return;
    this._progressEl.max = num;
    this._progressEl.setAttribute('max', String(num));
    this._syncVisualBar();
  }

  /** @returns {number|null} */
  getValue() {
    if (!this._progressEl.hasAttribute('value')) return null;
    const raw = Number(this._progressEl.getAttribute('value'));
    return Number.isFinite(raw) ? raw : null;
  }

  /** @param {number|null} [value] */
  setValue(value) {
    if (value === null || value === undefined) {
      this._progressEl.removeAttribute('value');
    } else {
      const num = Number(value);
      if (!Number.isFinite(num)) return;
      const clamped = Math.max(0, Math.min(this.getMax(), num));
      this._progressEl.value = clamped;
      this._progressEl.setAttribute('value', String(clamped));
    }
    this._syncVisualBar();
  }

  /** @returns {number|null} */
  getPercent() {
    const val = this.getValue();
    if (val === null) return null;
    return Math.round((val / this.getMax()) * 100);
  }

  _syncVisualBar() {
    if (!this._barEl) return;
    const pct = this.getPercent();
    if (pct === null) {
      this._barEl.style.width = '35%';
      this._barEl.setAttribute('data-indeterminate', 'true');
    } else {
      this._barEl.style.width = `${pct}%`;
      this._barEl.removeAttribute('data-indeterminate');
    }
  }

  processDimensions(override) {
    const incoming = override !== undefined ? override : this.attributes.dimensions;
    if (!incoming || typeof incoming !== 'object') return;
    if (incoming.width !== undefined) {
      this._dimensions.width = incoming.width;
      this.element.style.width =
        typeof incoming.width === 'number' ? `${incoming.width}px` : String(incoming.width);
    }
    if (incoming.height !== undefined) {
      this._dimensions.height = incoming.height;
      this.element.style.height =
        typeof incoming.height === 'number' ? `${incoming.height}px` : String(incoming.height);
    }
  }

  processBehaviour(override) {
    const incoming = override !== undefined ? override : this.attributes.behaviour;
    if (!incoming) return;
    mergeBehaviour(this._behaviour, incoming);
  }

  destroy() {
    clearTimeout(this._clickHoldTimer);
    clearTimeout(this._clickResetTimer);
    for (const id of this._rippleTimers) {
      clearTimeout(id);
    }
    this._rippleTimers.clear();
    super.destroy();
  }

  getReference() {
    const ref = {
      ...super.getReference(),
      getProgressElement: () => this.getProgressElement(),
      getValue: () => this.getValue(),
      setValue: (val) => {
        this.setValue(val);
        return this._activeRef || ref;
      },
      getMax: () => this.getMax(),
      setMax: (max) => {
        this.setMax(max);
        return this._activeRef || ref;
      },
      getPercent: () => this.getPercent(),
      setDimensions: (dims) => {
        this.processDimensions(dims);
        this.render();
      },
      setBehaviour: (behaviour) => this.processBehaviour(behaviour),
    };
    this._activeRef = ref;
    return ref;
  }
}

export { Progress };
