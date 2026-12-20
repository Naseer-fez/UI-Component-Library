import { BaseMedia } from './BaseMedia.js';

/**
 * Raw HTML <audio> parent component extending BaseMedia.
 */
class Audio extends BaseMedia {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-audio']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, baseClass = 'fw-audio', options = {}) {
    super(attributes, baseClass, 'audio', options);
  }

  /** @returns {HTMLAudioElement} */
  getAudioElement() {
    return this._mediaEl;
  }

  getReference() {
    const ref = {
      ...super.getReference(),
      getAudioElement: () => this.getAudioElement(),
    };
    this._activeRef = ref;
    return ref;
  }
}

export { Audio };
