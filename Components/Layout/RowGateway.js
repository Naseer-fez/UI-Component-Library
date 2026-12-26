import { Row } from './Row.js';

const ROW_REGISTRY = new Map([
  ['default', Row],
  ['row', Row],
]);

const LAYOUT_ATTRIBUTE_SCHEMA = {
  children: ['array'],
  attributes: ['object'],
  content: ['string', 'object', 'array'],
  reference: ['boolean'],
  identifiers: ['object'],
  css: ['object', 'string'],
  style: ['object', 'string'],
  className: ['string'],
  ariaLabel: ['string'],
  events: ['object'],
  dimensions: ['object'],
  gap: ['number', 'string'],
  align: ['string'],
  alignItems: ['string'],
  justify: ['string'],
  justifyContent: ['string'],
  wrap: ['boolean', 'string'],
  reverse: ['boolean'],
  id: ['string'],
  title: ['string'],
  hidden: ['boolean'],
  dir: ['string'],
  lang: ['string'],
  tabIndex: ['number', 'string'],
  role: ['string'],
};

const ROW_DEFINITION = {
  registry: ROW_REGISTRY,
  schema: LAYOUT_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Row',
  defaultReturnReference: true,
};

export { Row, ROW_REGISTRY, LAYOUT_ATTRIBUTE_SCHEMA as ROW_ATTRIBUTE_SCHEMA, ROW_DEFINITION };
