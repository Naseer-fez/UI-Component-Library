import { ChoiceControl } from './ChoiceControl.js';

/**
 * Parent Checkbox class wrapping native <input type="checkbox"> (single or group)
 * with all HTML checkbox attributes (checked, indeterminate, value, name, disabled,
 * required, readOnly, autofocus, form, tabIndex, ariaLabel) plus dynamic option
 * management (addOption, appendOption, deleteOption, popOption).
 */
class Checkbox extends ChoiceControl {
  constructor(attributes = {}, baseClass = 'fw-checkbox') {
    super('checkbox', attributes, baseClass);
  }

  setIndeterminate(indeterminate, targetValue) {
    const next = Boolean(indeterminate);
    if (targetValue !== undefined) {
      const targetStr = String(targetValue);
      for (const rec of this._itemRecords) {
        if (rec.item.value === targetStr) {
          rec.input.indeterminate = next;
          rec.item.indeterminate = next;
        }
      }
      return;
    }
    if (this._itemRecords[0]) {
      this._itemRecords[0].input.indeterminate = next;
      this._itemRecords[0].item.indeterminate = next;
    }
  }

  getReference() {
    return {
      ...super.getReference(),
      setIndeterminate: (val, targetValue) => this.setIndeterminate(val, targetValue),
    };
  }
}

export { Checkbox };
