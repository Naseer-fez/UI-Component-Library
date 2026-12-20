import { Video } from './Video.js';
import { ShapedVideo } from './ShapedVideo.js';

const VIDEO_REGISTRY = new Map([
  ['default', Video],
  ['raw', Video],
  ['video', Video],
]);

const VIDEO_ALLOWED_SHAPES = '*';

const VIDEO_ATTRIBUTE_SCHEMA = {
  src: ['string'],
  poster: ['string'],
  controls: ['boolean'],
  autoplay: ['boolean'],
  loop: ['boolean'],
  muted: ['boolean'],
  playsInline: ['boolean'],
  preload: ['string'],
  crossOrigin: ['string'],
  volume: ['number'],
  width: ['number', 'string'],
  height: ['number', 'string'],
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

const VIDEO_DEFINITION = {
  registry: VIDEO_REGISTRY,
  schema: VIDEO_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Video',
  allowedShapes: VIDEO_ALLOWED_SHAPES,
  shapeComponentClass: ShapedVideo,
};

export {
  Video,
  ShapedVideo,
  VIDEO_REGISTRY,
  VIDEO_ALLOWED_SHAPES,
  VIDEO_ATTRIBUTE_SCHEMA,
  VIDEO_DEFINITION,
};
