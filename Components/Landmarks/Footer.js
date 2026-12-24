import { LandmarkBase } from './LandmarkBase.js';

/** Raw HTML <footer> parent component. */
class Footer extends LandmarkBase {
  constructor(attributes = {}, baseClass = 'fw-footer', options = {}) {
    super(attributes, baseClass, 'footer', options);
  }
}

export { Footer };
