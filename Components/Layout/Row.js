import { FlexContainer } from './FlexContainer.js';

/**
 * Horizontal grouping container (`display: flex; flex-direction: row`).
 */
class Row extends FlexContainer {
  /**
   * @param {object} [config={}]
   */
  constructor(config = {}) {
    super(config, 'row', 'fw-row');
  }
}

export { Row };
