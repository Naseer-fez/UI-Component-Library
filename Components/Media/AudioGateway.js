import { Audio } from './Audio.js';
import { ShapedAudio } from './ShapedAudio.js';

const AUDIO_REGISTRY = new Map([
  ['default', Audio],
  ['raw', Audio],
  ['audio', Audio],
]);

const AUDIO_ALLOWED_SHAPES = '*';

const AUDIO_ATTRIBUTE_SCHEMA = {
  src: ['string'],
  controls: ['boolean'],
  autoplay: ['boolean'],
  loop: ['boolean'],
  muted: ['boolean'],
  preload: ['string'],
  crossOrigin: ['string'],
  volume: ['number'],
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
  behaviour: ['object'],
};

const AUDIO_DEFINITION = {
  registry: AUDIO_REGISTRY,
  schema: AUDIO_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Audio',
  allowedShapes: AUDIO_ALLOWED_SHAPES,
  shapeComponentClass: ShapedAudio,
};

export {
  Audio,
  ShapedAudio,
  AUDIO_REGISTRY,
  AUDIO_ALLOWED_SHAPES,
  AUDIO_ATTRIBUTE_SCHEMA,
  AUDIO_DEFINITION,
};
