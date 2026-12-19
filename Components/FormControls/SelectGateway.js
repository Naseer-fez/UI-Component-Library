import { Select } from './Select.js';
import { ShapedSelect } from './ShapedSelect.js';

const SELECT_REGISTRY = new Map();

const SELECT_ALLOWED_SHAPES = '*';

const SELECT_ATTRIBUTE_SCHEMA = {
  name: ['string'],
  value: ['string', 'array'],
  defaultValue: ['string', 'array'],
  placeholder: ['string'],
  label: ['string', 'object'],
  options: ['array'],
  multiple: ['boolean'],
  size: ['number'],
  disabled: ['boolean'],
  required: ['boolean'],
  autofocus: ['boolean'],
  autocomplete: ['string'],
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

const SELECT_DEFINITION = {
  registry: SELECT_REGISTRY,
  schema: SELECT_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Select',
  allowedShapes: SELECT_ALLOWED_SHAPES,
  shapeComponentClass: ShapedSelect,
};

export {
  Select,
  ShapedSelect,
  SELECT_REGISTRY,
  SELECT_ALLOWED_SHAPES,
  SELECT_ATTRIBUTE_SCHEMA,
  SELECT_DEFINITION,
};
