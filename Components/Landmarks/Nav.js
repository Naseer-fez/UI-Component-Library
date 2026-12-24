import { LandmarkBase } from './LandmarkBase.js';

/** Raw HTML <nav> parent component. */
class Nav extends LandmarkBase {
  constructor(attributes = {}, baseClass = 'fw-nav', options = {}) {
    super(attributes, baseClass, 'nav', options);
  }
}

export { Nav };
