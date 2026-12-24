import { LandmarkBase } from './LandmarkBase.js';

/** Raw HTML <section> parent component. */
class Section extends LandmarkBase {
  constructor(attributes = {}, baseClass = 'fw-section', options = {}) {
    super(attributes, baseClass, 'section', options);
  }
}

export { Section };
