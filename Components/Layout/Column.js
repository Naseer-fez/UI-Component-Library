import { FlexContainer } from './FlexContainer.js';

/**
 * Vertical grouping container (`display: flex; flex-direction: column`).
 */
class Column extends FlexContainer {
  /**
   * @param {object} [config={}]
   */
  constructor(config = {}) {
    super(config, 'column', 'fw-column');
  }
}

export { Column };
