import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

/**
 * Raw HTML <meter> parent component supporting value/min/max/low/high/optimum,
 * existing <meter> adoption, and optional behaviour.
 */
class Meter extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-meter']
   * @param {object} [options={}]
   * @param {boolean} [options.wrapHost=false] - Used by ShapedMeter to wrap <meter> in a <div>.
   */
  constructor(attributes = {}, baseClass = 'fw-meter', options = {}) {
    const useHost = Boolean(options.wrapHost);
    super(attributes, useHost ? `${baseClass}-host` : baseClass, useHost ? 'div' : 'meter');

    this._isWrappedHost = useHost;
    this._variantClass = useHost ? 'fw-meter-host--shaped' : 'fw-meter--default';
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
      this._contentWrap.className = 'fw-meter__content';
      this.element.appendChild(this._contentWrap);

      this._meterEl = document.createElement('meter');
      this._meterEl.className = 'fw-meter';
      this._contentWrap.appendChild(this._meterEl);

      this._trackEl = document.createElement('div');
      this._trackEl.className = 'fw-meter__track';
      this._barEl = document.createElement('div');
      this._barEl.className = 'fw-meter__bar fw-meter__bar--optimum';
      this._trackEl.appendChild(this._barEl);
      this._contentWrap.appendChild(this._trackEl);
    } else {
      this._meterEl = this.element;
      this._trackEl = null;
      this._barEl = null;
    }

    this.setRange({
      min: this.attributes.min !== undefined ? this.attributes.min : 0,
      max: this.attributes.max !== undefined ? this.attributes.max : 1,
      low: this.attributes.low,
      high: this.attributes.high,
      optimum: this.attributes.optimum,
    });
    this.setValue(this.attributes.value !== undefined ? this.attributes.value : 0);

    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._applyClasses();

    if (this.attributes.behaviour) {
      bindInteractiveBehaviour(this, { rippleClass: 'fw-meter__ripple' });
    }
  }

  /** @returns {HTMLMeterElement} */
  getMeterElement() {
    return this._meterEl;
  }

  _numAttr(name, fallback) {
    if (!this._meterEl.hasAttribute(name)) return fallback;
    const val = Number(this._meterEl.getAttribute(name));
    return Number.isFinite(val) ? val : fallback;
  }

  /** @returns {number} */
  getMin() {
    return this._numAttr('min', 0);
  }

  /** @param {number} [min=0] */
  setMin(min = 0) {
    if (typeof min !== 'number' || !Number.isFinite(min)) return;
    this._meterEl.min = min;
    this._meterEl.setAttribute('min', String(min));
    this._syncVisualBar();
  }

  /** @returns {number} */
  getMax() {
    return this._numAttr('max', 1);
  }

  /** @param {number} [max=1] */
  setMax(max = 1) {
    if (typeof max !== 'number' || !Number.isFinite(max)) return;
    this._meterEl.max = max;
    this._meterEl.setAttribute('max', String(max));
    this._syncVisualBar();
  }

  /** @returns {number} */
  getValue() {
    return this._numAttr('value', 0);
  }

  /** @param {number} [value=0] */
  setValue(value = 0) {
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    const min = this.getMin();
    const max = Math.max(min, this.getMax());
    const clamped = Math.max(min, Math.min(max, num));
    this._meterEl.value = clamped;
    this._meterEl.setAttribute('value', String(clamped));
    this._syncVisualBar();
  }

  /**
   * Updates any subset of `min`, `max`, `low`, `high`, `optimum`.
   * @param {object} [range={}]
   */
  setRange(range = {}) {
    if (!range || typeof range !== 'object') return;
    for (const key of ['min', 'max', 'low', 'high', 'optimum']) {
      if (typeof range[key] === 'number' && Number.isFinite(range[key])) {
        this._meterEl[key] = range[key];
        this._meterEl.setAttribute(key, String(range[key]));
      }
    }
    this._syncVisualBar();
  }

  _syncVisualBar() {
    if (!this._barEl) return;
    const min = this.getMin();
    const max = this.getMax();
    const span = max - min;
    const val = this.getValue();
    const pct = span > 0 ? Math.max(0, Math.min(100, ((val - min) / span) * 100)) : 0;
    this._barEl.style.width = `${Math.round(pct)}%`;

    const low = this._numAttr('low', min);
    const high = this._numAttr('high', max);
    const optimum = this._numAttr('optimum', (min + max) / 2);

    this._barEl.classList.remove(
      'fw-meter__bar--optimum',
      'fw-meter__bar--suboptimum',
      'fw-meter__bar--critical'
    );

    const optInLow = optimum < low;
    const optInHigh = optimum > high;
    const valInLow = val < low;
    const valInHigh = val > high;

    if ((optInLow && valInHigh) || (optInHigh && valInLow)) {
      this._barEl.classList.add('fw-meter__bar--critical');
    } else if (valInLow || valInHigh) {
      this._barEl.classList.add(optInLow || optInHigh ? 'fw-meter__bar--optimum' : 'fw-meter__bar--suboptimum');
    } else {
      this._barEl.classList.add(!optInLow && !optInHigh ? 'fw-meter__bar--optimum' : 'fw-meter__bar--suboptimum');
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
      getMeterElement: () => this.getMeterElement(),
      getValue: () => this.getValue(),
      setValue: (val) => {
        this.setValue(val);
        return this._activeRef || ref;
      },
      getMin: () => this.getMin(),
      setMin: (min) => {
        this.setMin(min);
        return this._activeRef || ref;
      },
      getMax: () => this.getMax(),
      setMax: (max) => {
        this.setMax(max);
        return this._activeRef || ref;
      },
      setRange: (range) => {
        this.setRange(range);
        return this._activeRef || ref;
      },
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

export { Meter };
