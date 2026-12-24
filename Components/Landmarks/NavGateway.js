import { Nav } from './Nav.js';
import { ShapedNav } from './ShapedNav.js';
import { buildLandmarkDefinition } from './LandmarkBase.js';

const { registry: NAV_REGISTRY, schema: NAV_ATTRIBUTE_SCHEMA, definition: NAV_DEFINITION } =
  buildLandmarkDefinition(Nav, ShapedNav, 'nav', 'Nav');

const NAV_ALLOWED_SHAPES = '*';

export { Nav, ShapedNav, NAV_REGISTRY, NAV_ALLOWED_SHAPES, NAV_ATTRIBUTE_SCHEMA, NAV_DEFINITION };
