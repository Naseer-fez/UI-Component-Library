import { Progress } from './Progress.js';
import { ShapedProgress } from './ShapedProgress.js';

const PROGRESS_REGISTRY = new Map([
  ['default', Progress],
  ['raw', Progress],
  ['progress', Progress],
]);

const PROGRESS_ALLOWED_SHAPES = '*';

const PROGRESS_ATTRIBUTE_SCHEMA = {
  value: ['number', 'null'],
  max: ['number'],
  element: ['object', 'string'],
  target: ['object', 'string'],
  htmlAttributes: ['object'],
  attrs: ['object'],
  ariaLabel: ['string'],
  className: ['string'],
  identifiers: ['object'],
  css: ['object', 'string'],
  reference: ['boolean'],
  events: ['object'],
  dimensions: ['object'],
  shape: ['string', 'object'],
  fill: ['string', 'object'],
  stroke: ['string', 'object'],
  shadow: ['string', 'object'],
  behaviour: ['object'],
};

const PROGRESS_DEFINITION = {
  registry: PROGRESS_REGISTRY,
  schema: PROGRESS_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Progress',
  allowedShapes: PROGRESS_ALLOWED_SHAPES,
  shapeComponentClass: ShapedProgress,
};

export {
  Progress,
  ShapedProgress,
  PROGRESS_REGISTRY,
  PROGRESS_ALLOWED_SHAPES,
  PROGRESS_ATTRIBUTE_SCHEMA,
  PROGRESS_DEFINITION,
};
