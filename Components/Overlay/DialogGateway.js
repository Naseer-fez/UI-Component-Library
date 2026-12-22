import { Dialog } from './Dialog.js';
import { ShapedDialog } from './ShapedDialog.js';

const DIALOG_REGISTRY = new Map([
  ['default', Dialog],
  ['raw', Dialog],
  ['dialog', Dialog],
]);

const DIALOG_ALLOWED_SHAPES = '*';

const DIALOG_ATTRIBUTE_SCHEMA = {
  open: ['boolean'],
  modal: ['boolean'],
  closeOnBackdrop: ['boolean'],
  returnValue: ['string'],
  content: ['string', 'number', 'object', 'array'],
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
  behaviour: ['object'],
  fitToContainer: ['boolean'],
  minFontSize: ['number'],
};

const DIALOG_DEFINITION = {
  registry: DIALOG_REGISTRY,
  schema: DIALOG_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Dialog',
  allowedShapes: DIALOG_ALLOWED_SHAPES,
  shapeComponentClass: ShapedDialog,
};

export {
  Dialog,
  ShapedDialog,
  DIALOG_REGISTRY,
  DIALOG_ALLOWED_SHAPES,
  DIALOG_ATTRIBUTE_SCHEMA,
  DIALOG_DEFINITION,
};
