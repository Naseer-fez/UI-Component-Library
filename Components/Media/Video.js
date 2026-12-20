import { BaseMedia } from './BaseMedia.js';

/**
 * Raw HTML <video> parent component extending BaseMedia with poster, playsInline,
 * and width/height attribute support.
 */
class Video extends BaseMedia {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-video']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, baseClass = 'fw-video', options = {}) {
    super(attributes, baseClass, 'video', options);

    if (typeof this.attributes.poster === 'string' && this.attributes.poster.trim()) {
      this.setPoster(this.attributes.poster.trim());
    }
    if (this.attributes.playsInline) {
      this._mediaEl.playsInline = true;
      this._mediaEl.setAttribute('playsinline', '');
    }
    if (typeof this.attributes.width === 'number' || typeof this.attributes.width === 'string') {
      this._mediaEl.setAttribute('width', String(this.attributes.width));
    }
    if (typeof this.attributes.height === 'number' || typeof this.attributes.height === 'string') {
      this._mediaEl.setAttribute('height', String(this.attributes.height));
    }
  }

  /** @returns {HTMLVideoElement} */
  getVideoElement() {
    return this._mediaEl;
  }

  /** @param {string} [poster=''] */
  setPoster(poster = '') {
    if (!poster) {
      this._mediaEl.removeAttribute('poster');
    } else {
      this._mediaEl.setAttribute('poster', String(poster));
    }
  }

  getReference() {
    const ref = {
      ...super.getReference(),
      getVideoElement: () => this.getVideoElement(),
      setPoster: (poster = '') => {
        this.setPoster(poster);
        return this._activeRef || ref;
      },
    };
    this._activeRef = ref;
    return ref;
  }
}

export { Video };
