import { Header } from './Header.js';
import { ShapedHeader } from './ShapedHeader.js';
import { buildLandmarkDefinition } from './LandmarkBase.js';

const { registry: HEADER_REGISTRY, schema: HEADER_ATTRIBUTE_SCHEMA, definition: HEADER_DEFINITION } =
  buildLandmarkDefinition(Header, ShapedHeader, 'header', 'Header');

const HEADER_ALLOWED_SHAPES = '*';

export { Header, ShapedHeader, HEADER_REGISTRY, HEADER_ALLOWED_SHAPES, HEADER_ATTRIBUTE_SCHEMA, HEADER_DEFINITION };
