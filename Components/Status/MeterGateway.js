import { Meter } from './Meter.js';
import { ShapedMeter } from './ShapedMeter.js';

const METER_REGISTRY = new Map([
  ['default', Meter],
  ['raw', Meter],
  ['meter', Meter],
]);

const METER_ALLOWED_SHAPES = '*';

const METER_ATTRIBUTE_SCHEMA = {
  value: ['number'],
  min: ['number'],
  max: ['number'],
  low: ['number'],
  high: ['number'],
  optimum: ['number'],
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

const METER_DEFINITION = {
  registry: METER_REGISTRY,
  schema: METER_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Meter',
  allowedShapes: METER_ALLOWED_SHAPES,
  shapeComponentClass: ShapedMeter,
};

export {
  Meter,
  ShapedMeter,
  METER_REGISTRY,
  METER_ALLOWED_SHAPES,
  METER_ATTRIBUTE_SCHEMA,
  METER_DEFINITION,
};
