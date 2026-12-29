import { List } from './List.js';
import { ShapedList } from './ShapedList.js';

class OrderedList extends List {
  constructor(attributes = {}) {
    super({ ...attributes, ordered: true });
  }
}

const LIST_REGISTRY = new Map([
  ['default', List],
  ['raw', List],
  ['unordered', List],
  ['ul', List],
  ['ordered', OrderedList],
  ['ol', OrderedList],
]);

const LIST_ALLOWED_SHAPES = '*';

const LIST_ATTRIBUTE_SCHEMA = {
  items: ['array'],
  ordered: ['boolean'],
  tag: ['string'],
  type: ['string'],
  start: ['number'],
  reversed: ['boolean'],
  marker: ['string'],
  layout: ['string'],
  columns: ['number'],
  gap: ['number', 'string'],
  emptyText: ['string'],
  hoverable: ['boolean'],
  divided: ['boolean'],
  compact: ['boolean'],
  itemShape: ['string', 'object'],
  itemFill: ['string', 'object'],
  itemStroke: ['string', 'object'],
  itemPadding: ['number', 'string'],
  itemCss: ['object'],
  element: ['object', 'string'],
  target: ['object', 'string'],
  href: ['string'],
  link: ['string', 'object'],
  linkTarget: ['string'],
  rel: ['string'],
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
  fitToContainer: ['boolean'],
  minFontSize: ['number'],
};

const LIST_DEFINITION = {
  registry: LIST_REGISTRY,
  schema: LIST_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'List',
  allowedShapes: LIST_ALLOWED_SHAPES,
  shapeComponentClass: ShapedList,
  defaultReturnReference: true,
};

export {
  List,
  ShapedList,
  LIST_REGISTRY,
  LIST_ALLOWED_SHAPES,
  LIST_ATTRIBUTE_SCHEMA,
  LIST_DEFINITION,
};
