import { Column } from './Column.js';
import { ROW_ATTRIBUTE_SCHEMA } from './RowGateway.js';

const COLUMN_REGISTRY = new Map([
  ['default', Column],
  ['column', Column],
]);

const COLUMN_ATTRIBUTE_SCHEMA = {
  ...ROW_ATTRIBUTE_SCHEMA,
};

const COLUMN_DEFINITION = {
  registry: COLUMN_REGISTRY,
  schema: COLUMN_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Column',
  defaultReturnReference: true,
};

export { Column, COLUMN_REGISTRY, COLUMN_ATTRIBUTE_SCHEMA, COLUMN_DEFINITION };
