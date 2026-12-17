import { Table } from './Table.js';
import { ShapedTable } from './ShapedTable.js';

const TABLE_REGISTRY = new Map();

const TABLE_ALLOWED_SHAPES = '*';

const TABLE_ATTRIBUTE_SCHEMA = {
  data: ['array'],
  rows: ['array'],
  headers: ['array'],
  caption: ['string'],
  emptyText: ['string'],
  element: ['object', 'string'],
  target: ['object', 'string'],
  striped: ['boolean'],
  bordered: ['boolean'],
  hoverable: ['boolean'],
  compact: ['boolean'],
  colWidths: ['array'],
  rowHeights: ['array'],
  gap: ['number', 'string'],
  cellPadding: ['number', 'string'],
  cellShape: ['string', 'object'],
  cellFill: ['string', 'object'],
  cellStroke: ['string', 'object'],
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
  fitToContainer: ['boolean'],
  minFontSize: ['number'],
};

const TABLE_DEFINITION = {
  registry: TABLE_REGISTRY,
  schema: TABLE_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Table',
  allowedShapes: TABLE_ALLOWED_SHAPES,
  shapeComponentClass: ShapedTable,
  defaultReturnReference: true,
};

export {
  Table,
  ShapedTable,
  TABLE_REGISTRY,
  TABLE_ALLOWED_SHAPES,
  TABLE_ATTRIBUTE_SCHEMA,
  TABLE_DEFINITION,
};
