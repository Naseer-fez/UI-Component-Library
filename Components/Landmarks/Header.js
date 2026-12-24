import { LandmarkBase } from './LandmarkBase.js';

/** Raw HTML <header> parent component. */
class Header extends LandmarkBase {
  constructor(attributes = {}, baseClass = 'fw-header', options = {}) {
    super(attributes, baseClass, 'header', options);
  }
}

export { Header };
