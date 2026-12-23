import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

const IMG_HTML_ATTRS = [
  'alt',
  'loading',
  'decoding',
  'srcset',
  'sizes',
  'crossOrigin',
  'referrerPolicy',
  'fetchPriority',
  'useMap',
];

/**
 * Raw HTML <img> parent component supporting all standard <img> attributes,
 * existing <img> element adoption, simple src/alt getters & setters,
 * objectFit/dimensions, and optional hover/click animations.
 */
class Image extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-image']
   * @param {object} [options={}]
   * @param {boolean} [options.wrapHost=false] - Used by ShapedImage to host <img> inside a <span>.
   */
  constructor(attributes = {}, baseClass = 'fw-image', options = {}) {
    const useHost = Boolean(options.wrapHost);
    super(attributes, useHost ? `${baseClass}-host` : baseClass, useHost ? 'span' : 'img');

    this._isWrappedHost = useHost;
    this._variantClass = useHost ? 'fw-image-host--shaped' : 'fw-image--default';
    this._dimensions = { width: 'auto', height: 'auto' };
    this._behaviour = {
      ...DEFAULT_BEHAVIOUR,
      hoverPull: false,
      clickPress: false,
      hoverScale: 1.04,
      pressScale: 0.96,
      pressY: 2,
    };
    this._rippleTimers = new Set();
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._isHovered = false;
    this._isClicking = false;
    this._activeZone = 'center';

    if (useHost) {
      this._contentWrap = document.createElement('span');
      this._contentWrap.className = 'fw-image__content';
      this.element.appendChild(this._contentWrap);

      this._imgEl = document.createElement('img');
      this._imgEl.className = 'fw-image';
      this._contentWrap.appendChild(this._imgEl);
    } else {
      this._imgEl = this.element;
    }

    this._applyImageAttributes();
    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._applyClasses();

    if (this.attributes.behaviour) {
      bindInteractiveBehaviour(this, { rippleClass: 'fw-image__ripple' });
    }
  }

  _applyImageAttributes() {
    if (this.attributes.src !== undefined) {
      this.setSrc(this.attributes.src);
    }
    if (this.attributes.alt !== undefined) {
      this.setAlt(this.attributes.alt);
    } else if (!this._imgEl.hasAttribute('alt')) {
      this._imgEl.setAttribute('alt', '');
    }

    for (const key of IMG_HTML_ATTRS) {
      const val = this.attributes[key];
      if (val !== undefined && val !== null) {
        this._imgEl.setAttribute(key.toLowerCase(), String(val));
      }
    }

    if (this.attributes.isMap) {
      this._imgEl.setAttribute('ismap', '');
    }
    if (typeof this.attributes.width === 'number' || typeof this.attributes.width === 'string') {
      this._imgEl.setAttribute('width', String(this.attributes.width));
    }
    if (typeof this.attributes.height === 'number' || typeof this.attributes.height === 'string') {
      this._imgEl.setAttribute('height', String(this.attributes.height));
    }
    if (typeof this.attributes.objectFit === 'string' && this.attributes.objectFit.trim()) {
      this._imgEl.style.objectFit = this.attributes.objectFit.trim();
    }
    if (typeof this.attributes.objectPosition === 'string' && this.attributes.objectPosition.trim()) {
      this._imgEl.style.objectPosition = this.attributes.objectPosition.trim();
    }
  }

  /** @returns {HTMLImageElement} */
  getImageElement() {
    return this._imgEl;
  }

  /** @returns {string} */
  getSrc() {
    return this._imgEl.getAttribute('src') || '';
  }

  /** @param {string} [src=''] */
  setSrc(src = '') {
    if (src === null || src === undefined || src === '') {
      this._imgEl.removeAttribute('src');
    } else {
      this._imgEl.setAttribute('src', String(src));
    }
  }

  /** @returns {string} */
  getAlt() {
    return this._imgEl.getAttribute('alt') ?? '';
  }

  /** @param {string} [alt=''] */
  setAlt(alt = '') {
    this._imgEl.setAttribute('alt', alt === null || alt === undefined ? '' : String(alt));
  }

  /** @param {string} [fit='cover'] */
  setObjectFit(fit = 'cover') {
    if (typeof fit === 'string' && fit.trim()) {
      this._imgEl.style.objectFit = fit.trim();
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
      getImageElement: () => this.getImageElement(),
      getSrc: () => this.getSrc(),
      setSrc: (src = '') => {
        this.setSrc(src);
        return ref;
      },
      getAlt: () => this.getAlt(),
      setAlt: (alt = '') => {
        this.setAlt(alt);
        return ref;
      },
      setObjectFit: (fit = 'cover') => {
        this.setObjectFit(fit);
        return ref;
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

export { Image };
