import { Input } from './Input.js';
import { ShapedInput } from './ShapedInput.js';

const INPUT_REGISTRY = new Map();

const INPUT_ALLOWED_SHAPES = '*';

const INPUT_ATTRIBUTE_SCHEMA = {
  type: ['string'],
  value: ['string', 'number', 'boolean'],
  defaultValue: ['string', 'number', 'boolean'],
  placeholder: ['string'],
  label: ['string'],
  prefix: ['string', 'number', 'object'],
  suffix: ['string', 'number', 'object'],
  showInput: ['boolean'],
  inputVisible: ['boolean'],
  name: ['string'],
  disabled: ['boolean'],
  readOnly: ['boolean'],
  required: ['boolean'],
  min: ['number', 'string'],
  max: ['number', 'string'],
  step: ['number', 'string'],
  minLength: ['number'],
  maxLength: ['number'],
  pattern: ['string'],
  autocomplete: ['string'],
  autofocus: ['boolean'],
  multiple: ['boolean'],
  accept: ['string'],
  checked: ['boolean'],
  list: ['string'],
  inputMode: ['string'],
  spellcheck: ['boolean'],
  rows: ['number'],
  cols: ['number'],
  size: ['number'],
  tabIndex: ['number'],
  form: ['string'],
  alt: ['string'],
  src: ['string'],
  capture: ['string'],
  dirname: ['string'],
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

const INPUT_DELEGATE_TYPES = new Set(['textarea', 'select', 'checkbox', 'radio']);

const INPUT_DEFINITION = {
  registry: INPUT_REGISTRY,
  schema: INPUT_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Input',
  allowedShapes: INPUT_ALLOWED_SHAPES,
  shapeComponentClass: ShapedInput,
  resolveDelegate: (attributes) => {
    const raw = typeof attributes?.type === 'string' ? attributes.type.trim().toLowerCase() : '';
    return INPUT_DELEGATE_TYPES.has(raw) ? raw : null;
  },
};

export {
  Input,
  ShapedInput,
  INPUT_REGISTRY,
  INPUT_ALLOWED_SHAPES,
  INPUT_ATTRIBUTE_SCHEMA,
  INPUT_DEFINITION,
};
