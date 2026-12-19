import { Checkbox } from './Checkbox.js';
import { ShapedCheckbox } from './ShapedCheckbox.js';

const CHECKBOX_REGISTRY = new Map();

const CHECKBOX_ALLOWED_SHAPES = '*';

const CHECKBOX_ATTRIBUTE_SCHEMA = {
  name: ['string'],
  value: ['string', 'number', 'boolean', 'array'],
  checked: ['boolean'],
  defaultChecked: ['boolean'],
  indeterminate: ['boolean'],
  label: ['string', 'object'],
  options: ['array'],
  direction: ['string'],
  disabled: ['boolean'],
  readOnly: ['boolean'],
  required: ['boolean'],
  autofocus: ['boolean'],
  form: ['string'],
  tabIndex: ['number'],
  ariaLabel: ['string'],
  className: ['string'],
  identifiers: ['object'],
  css: ['object', 'string'],
  reference: ['boolean'],
  events: ['object'],
  actions: ['object'],
  behaviour: ['object'],
  dimensions: ['object'],
  shape: ['string', 'object'],
  fill: ['string', 'object'],
  stroke: ['string', 'object'],
  shadow: ['string', 'object'],
  typography: ['object'],
  fitToContainer: ['boolean'],
  minFontSize: ['number'],
};

const CHECKBOX_DEFINITION = {
  registry: CHECKBOX_REGISTRY,
  schema: CHECKBOX_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Checkbox',
  allowedShapes: CHECKBOX_ALLOWED_SHAPES,
  shapeComponentClass: ShapedCheckbox,
};

export {
  Checkbox,
  ShapedCheckbox,
  CHECKBOX_REGISTRY,
  CHECKBOX_ALLOWED_SHAPES,
  CHECKBOX_ATTRIBUTE_SCHEMA,
  CHECKBOX_DEFINITION,
};
