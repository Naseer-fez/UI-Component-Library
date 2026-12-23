import { Image } from './Image.js';
import { ShapedImage } from './ShapedImage.js';

const IMAGE_REGISTRY = new Map([
  ['default', Image],
  ['raw', Image],
  ['img', Image],
]);

const IMAGE_ALLOWED_SHAPES = '*';

const IMAGE_ATTRIBUTE_SCHEMA = {
  src: ['string'],
  alt: ['string'],
  width: ['number', 'string'],
  height: ['number', 'string'],
  loading: ['string'],
  decoding: ['string'],
  srcset: ['string'],
  sizes: ['string'],
  crossOrigin: ['string'],
  referrerPolicy: ['string'],
  fetchPriority: ['string'],
  useMap: ['string'],
  isMap: ['boolean'],
  objectFit: ['string'],
  objectPosition: ['string'],
  href: ['string'],
  link: ['string', 'object'],
  linkTarget: ['string'],
  rel: ['string'],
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

const IMAGE_DEFINITION = {
  registry: IMAGE_REGISTRY,
  schema: IMAGE_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Image',
  allowedShapes: IMAGE_ALLOWED_SHAPES,
  shapeComponentClass: ShapedImage,
  defaultReturnReference: true,
};

export {
  Image,
  ShapedImage,
  IMAGE_REGISTRY,
  IMAGE_ALLOWED_SHAPES,
  IMAGE_ATTRIBUTE_SCHEMA,
  IMAGE_DEFINITION,
};
