import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

/**
 * Raw HTML <canvas> parent component supporting width/height attributes,
 * getContext(), clear(), toDataURL(), existing <canvas> adoption, and optional behaviour.
 */
class Canvas extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-canvas']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, baseClass = 'fw-canvas', options = {}) {
    const useHost = Boolean(options.wrapHost);
    super(attributes, useHost ? `${baseClass}-host` : baseClass, useHost ? 'div' : 'canvas');

    this._isWrappedHost = useHost;
    this._variantClass = useHost ? 'fw-canvas-host--shaped' : 'fw-canvas--default';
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
      this._contentWrap.className = 'fw-canvas__content';
      this.element.appendChild(this._contentWrap);

      this._canvasEl = document.createElement('canvas');
      this._canvasEl.className = 'fw-canvas';
      this._contentWrap.appendChild(this._canvasEl);
    } else {
      this._canvasEl = this.element;
    }

    if (typeof this.attributes.width === 'number') {
      this._canvasEl.width = this.attributes.width;
    }
    if (typeof this.attributes.height === 'number') {
      this._canvasEl.height = this.attributes.height;
    }

    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._applyClasses();

    if (this.attributes.behaviour) {
      bindInteractiveBehaviour(this, { rippleClass: 'fw-canvas__ripple' });
    }
  }

  /** @returns {HTMLCanvasElement} */
  getCanvasElement() {
    return this._canvasEl;
  }

  /**
   * @param {string} [contextId='2d']
   * @param {object} [options]
   * @returns {RenderingContext|null}
   */
  getContext(contextId = '2d', options) {
    if (typeof this._canvasEl.getContext !== 'function') return null;
    try {
      return this._canvasEl.getContext(contextId, options);
    } catch {
      return null;
    }
  }

  clear() {
    const ctx = this.getContext('2d');
    if (ctx && typeof ctx.clearRect === 'function') {
      ctx.clearRect(0, 0, this._canvasEl.width || 0, this._canvasEl.height || 0);
    }
  }

  /**
   * @param {string} [type='image/png']
   * @param {number} [quality]
   * @returns {string}
   */
  toDataURL(type = 'image/png', quality) {
    if (typeof this._canvasEl.toDataURL !== 'function') return '';
    try {
      return this._canvasEl.toDataURL(type, quality);
    } catch {
      return '';
    }
  }

  /** @param {number} width @param {number} height */
  setSize(width, height) {
    if (typeof width === 'number' && Number.isFinite(width)) this._canvasEl.width = width;
    if (typeof height === 'number' && Number.isFinite(height)) this._canvasEl.height = height;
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
      getCanvasElement: () => this.getCanvasElement(),
      getContext: (contextId = '2d', options) => this.getContext(contextId, options),
      clear: () => {
        this.clear();
        return this._activeRef || ref;
      },
      toDataURL: (type = 'image/png', quality) => this.toDataURL(type, quality),
      setSize: (w, h) => {
        this.setSize(w, h);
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

export { Canvas };
