import { Accordion } from './Accordion.js';
import { ShapedAccordion } from './ShapedAccordion.js';

const ACCORDION_REGISTRY = new Map([
  ['default', Accordion],
  ['raw', Accordion],
  ['details', Accordion],
]);

const ACCORDION_ALLOWED_SHAPES = '*';

const ACCORDION_ATTRIBUTE_SCHEMA = {
  summary: ['string', 'number'],
  content: ['string', 'number', 'object', 'array'],
  open: ['boolean'],
  name: ['string'],
  disabled: ['boolean'],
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
  typography: ['object'],
  behaviour: ['object', 'boolean'],
  fitToContainer: ['boolean'],
  minFontSize: ['number'],
};

const ACCORDION_DEFINITION = {
  registry: ACCORDION_REGISTRY,
  schema: ACCORDION_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Accordion',
  allowedShapes: ACCORDION_ALLOWED_SHAPES,
  shapeComponentClass: ShapedAccordion,
};

export {
  Accordion,
  ShapedAccordion,
  ACCORDION_REGISTRY,
  ACCORDION_ALLOWED_SHAPES,
  ACCORDION_ATTRIBUTE_SCHEMA,
  ACCORDION_DEFINITION,
};
