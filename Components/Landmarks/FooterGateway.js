import { Footer } from './Footer.js';
import { ShapedFooter } from './ShapedFooter.js';
import { buildLandmarkDefinition } from './LandmarkBase.js';

const { registry: FOOTER_REGISTRY, schema: FOOTER_ATTRIBUTE_SCHEMA, definition: FOOTER_DEFINITION } =
  buildLandmarkDefinition(Footer, ShapedFooter, 'footer', 'Footer');

const FOOTER_ALLOWED_SHAPES = '*';

export { Footer, ShapedFooter, FOOTER_REGISTRY, FOOTER_ALLOWED_SHAPES, FOOTER_ATTRIBUTE_SCHEMA, FOOTER_DEFINITION };
