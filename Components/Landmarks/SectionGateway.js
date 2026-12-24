import { Section } from './Section.js';
import { ShapedSection } from './ShapedSection.js';
import { buildLandmarkDefinition } from './LandmarkBase.js';

const { registry: SECTION_REGISTRY, schema: SECTION_ATTRIBUTE_SCHEMA, definition: SECTION_DEFINITION } =
  buildLandmarkDefinition(Section, ShapedSection, 'section', 'Section');

const SECTION_ALLOWED_SHAPES = '*';

export { Section, ShapedSection, SECTION_REGISTRY, SECTION_ALLOWED_SHAPES, SECTION_ATTRIBUTE_SCHEMA, SECTION_DEFINITION };
