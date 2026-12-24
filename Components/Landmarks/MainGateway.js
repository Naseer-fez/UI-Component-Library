import { Main } from './Main.js';
import { ShapedMain } from './ShapedMain.js';
import { buildLandmarkDefinition } from './LandmarkBase.js';

const { registry: MAIN_REGISTRY, schema: MAIN_ATTRIBUTE_SCHEMA, definition: MAIN_DEFINITION } =
  buildLandmarkDefinition(Main, ShapedMain, 'main', 'Main');

const MAIN_ALLOWED_SHAPES = '*';

export { Main, ShapedMain, MAIN_REGISTRY, MAIN_ALLOWED_SHAPES, MAIN_ATTRIBUTE_SCHEMA, MAIN_DEFINITION };
