import { Textarea } from './Textarea.js';
import { ShapedTextarea } from './ShapedTextarea.js';
import { INPUT_ATTRIBUTE_SCHEMA } from '../Input/InputGateway.js';

const TEXTAREA_REGISTRY = new Map();

const TEXTAREA_ALLOWED_SHAPES = '*';

const TEXTAREA_ATTRIBUTE_SCHEMA = {
  ...INPUT_ATTRIBUTE_SCHEMA,
  wrap: ['string'],
  resize: ['string'],
  resizable: ['boolean'],
  containerResizable: ['boolean'],
  autoResize: ['boolean'],
};

const TEXTAREA_DEFINITION = {
  registry: TEXTAREA_REGISTRY,
  schema: TEXTAREA_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Textarea',
  allowedShapes: TEXTAREA_ALLOWED_SHAPES,
  shapeComponentClass: ShapedTextarea,
};

export {
  Textarea,
  ShapedTextarea,
  TEXTAREA_REGISTRY,
  TEXTAREA_ALLOWED_SHAPES,
  TEXTAREA_ATTRIBUTE_SCHEMA,
  TEXTAREA_DEFINITION,
};
