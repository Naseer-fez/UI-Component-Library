import { LandmarkBase } from './LandmarkBase.js';

/** Raw HTML <main> parent component. */
class Main extends LandmarkBase {
  constructor(attributes = {}, baseClass = 'fw-main', options = {}) {
    super(attributes, baseClass, 'main', options);
  }
}

export { Main };
