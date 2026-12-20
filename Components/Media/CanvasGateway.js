import { Canvas } from './Canvas.js';
import { ShapedCanvas } from './ShapedCanvas.js';

const CANVAS_REGISTRY = new Map([
  ['default', Canvas],
  ['raw', Canvas],
  ['canvas', Canvas],
]);

const CANVAS_ALLOWED_SHAPES = '*';

const CANVAS_ATTRIBUTE_SCHEMA = {
  width: ['number'],
  height: ['number'],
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

const CANVAS_DEFINITION = {
  registry: CANVAS_REGISTRY,
  schema: CANVAS_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Canvas',
  allowedShapes: CANVAS_ALLOWED_SHAPES,
  shapeComponentClass: ShapedCanvas,
};

export {
  Canvas,
  ShapedCanvas,
  CANVAS_REGISTRY,
  CANVAS_ALLOWED_SHAPES,
  CANVAS_ATTRIBUTE_SCHEMA,
  CANVAS_DEFINITION,
};
