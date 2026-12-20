import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

const MEDIA_BOOL_ATTRS = ['controls', 'autoplay', 'loop', 'muted'];

/**
 * Shared parent class for HTMLMediaElement wrappers (Video, Audio).
 * Handles src, controls, autoplay, loop, muted, preload, volume, play/pause,
 * existing element adoption, dimensions, and optional InteractiveBehaviour.
 */
class BaseMedia extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-media']
   * @param {string} [tag='video']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, baseClass = 'fw-media', tag = 'video', options = {}) {
    const useHost = Boolean(options.wrapHost);
    super(attributes, useHost ? `${baseClass}-host` : baseClass, useHost ? 'div' : tag);

    this._mediaTag = tag;
    this._isWrappedHost = useHost;
    this._variantClass = useHost ? `${baseClass}-host--shaped` : `${baseClass}--default`;
    this._dimensions = { width: 'auto', height: 'auto' };
    this._behaviour = {
      ...DEFAULT_BEHAVIOUR,
      hoverPull: false,
      clickPress: false,
      hoverScale: 1.02,
      pressScale: 0.98,
    };
    this._rippleTimers = new Set();
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._isHovered = false;
    this._isClicking = false;
    this._activeZone = 'center';

    if (useHost) {
      this._contentWrap = document.createElement('div');
      this._contentWrap.className = `${baseClass}__content`;
      this.element.appendChild(this._contentWrap);

      this._mediaEl = document.createElement(tag);
      this._mediaEl.className = baseClass;
      this._contentWrap.appendChild(this._mediaEl);
    } else {
      this._mediaEl = this.element;
    }

    this._applyMediaAttributes();
    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._applyClasses();

    if (this.attributes.behaviour) {
      bindInteractiveBehaviour(this, { rippleClass: `${baseClass}__ripple` });
    }
  }

  _applyMediaAttributes() {
    if (this.attributes.src !== undefined) {
      this.setSrc(this.attributes.src);
    }
    const controls = this.attributes.controls !== undefined ? Boolean(this.attributes.controls) : true;
    this._mediaEl.controls = controls;
    if (controls) {
      this._mediaEl.setAttribute('controls', '');
    } else {
      this._mediaEl.removeAttribute('controls');
    }

    for (const attr of MEDIA_BOOL_ATTRS) {
      if (attr === 'controls') continue;
      if (this.attributes[attr] !== undefined) {
        const val = Boolean(this.attributes[attr]);
        this._mediaEl[attr] = val;
        if (val) this._mediaEl.setAttribute(attr, '');
        else this._mediaEl.removeAttribute(attr);
      }
    }

    if (typeof this.attributes.preload === 'string' && this.attributes.preload.trim()) {
      this._mediaEl.setAttribute('preload', this.attributes.preload.trim());
    }
    if (typeof this.attributes.crossOrigin === 'string' && this.attributes.crossOrigin.trim()) {
      this._mediaEl.setAttribute('crossorigin', this.attributes.crossOrigin.trim());
    }
    if (typeof this.attributes.volume === 'number' && Number.isFinite(this.attributes.volume)) {
      this.setVolume(this.attributes.volume);
    }
  }

  /** @returns {HTMLMediaElement} */
  getMediaElement() {
    return this._mediaEl;
  }

  /** @returns {string} */
  getSrc() {
    return this._mediaEl.getAttribute('src') || '';
  }

  /** @param {string} [src=''] */
  setSrc(src = '') {
    if (src === null || src === undefined || src === '') {
      this._mediaEl.removeAttribute('src');
    } else {
      this._mediaEl.setAttribute('src', String(src));
    }
  }

  /** @returns {Promise<void>|undefined} */
  play() {
    if (typeof this._mediaEl.play === 'function') {
      return this._mediaEl.play();
    }
    return undefined;
  }

  pause() {
    if (typeof this._mediaEl.pause === 'function') {
      this._mediaEl.pause();
    }
  }

  /** @returns {boolean} */
  isPaused() {
    return Boolean(this._mediaEl.paused);
  }

  /** @param {boolean} muted */
  setMuted(muted) {
    const val = Boolean(muted);
    this._mediaEl.muted = val;
    if (val) this._mediaEl.setAttribute('muted', '');
    else this._mediaEl.removeAttribute('muted');
  }

  /** @param {number} volume */
  setVolume(volume) {
    if (typeof volume !== 'number' || !Number.isFinite(volume)) return;
    this._mediaEl.volume = Math.max(0, Math.min(1, volume));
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
      getMediaElement: () => this.getMediaElement(),
      getSrc: () => this.getSrc(),
      setSrc: (src = '') => {
        this.setSrc(src);
        return this._activeRef || ref;
      },
      play: () => this.play(),
      pause: () => {
        this.pause();
        return this._activeRef || ref;
      },
      isPaused: () => this.isPaused(),
      setMuted: (muted) => {
        this.setMuted(muted);
        return this._activeRef || ref;
      },
      setVolume: (volume) => {
        this.setVolume(volume);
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

export { BaseMedia };
