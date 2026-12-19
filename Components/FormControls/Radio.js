import { ChoiceControl } from './ChoiceControl.js';

/**
 * Parent Radio class wrapping native <input type="radio"> (single or radiogroup)
 * with all HTML radio attributes (checked, value, name, disabled, required,
 * readOnly, autofocus, form, tabIndex, ariaLabel) plus dynamic option management
 * (addOption, appendOption, deleteOption, popOption).
 */
class Radio extends ChoiceControl {
  constructor(attributes = {}, baseClass = 'fw-radio') {
    super('radio', attributes, baseClass);
  }
}

export { Radio };
