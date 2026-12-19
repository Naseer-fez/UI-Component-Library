import { Radio } from './Radio.js';
import { ShapedRadio } from './ShapedRadio.js';

const RADIO_REGISTRY = new Map();

const RADIO_ALLOWED_SHAPES = '*';

const RADIO_ATTRIBUTE_SCHEMA = {
  name: ['string'],
  value: ['string', 'number', 'boolean'],
  checked: ['boolean'],
  defaultChecked: ['boolean'],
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

const RADIO_DEFINITION = {
  registry: RADIO_REGISTRY,
  schema: RADIO_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Radio',
  allowedShapes: RADIO_ALLOWED_SHAPES,
  shapeComponentClass: ShapedRadio,
};

export {
  Radio,
  ShapedRadio,
  RADIO_REGISTRY,
  RADIO_ALLOWED_SHAPES,
  RADIO_ATTRIBUTE_SCHEMA,
  RADIO_DEFINITION,
};
