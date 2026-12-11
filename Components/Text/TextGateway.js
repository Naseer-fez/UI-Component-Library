import { Text } from './Text.js';
import { DefaultText } from './Default/DefaultText.js';
import { GradientText } from './Gradient/GradientText.js';
import { OutlineText } from './Outline/OutlineText.js';
import { GlowText } from './Glow/GlowText.js';
import { ShimmerText } from './Shimmer/ShimmerText.js';
import { TypewriterText } from './Typewriter/TypewriterText.js';

const TEXT_REGISTRY = new Map([
  ['default', DefaultText],
  ['gradient', GradientText],
  ['outline', OutlineText],
  ['glow', GlowText],
  ['shimmer', ShimmerText],
  ['typewriter', TypewriterText],
]);

const TEXT_ATTRIBUTE_SCHEMA = {
  content: ['string', 'number'],
  text: ['string', 'number'],
  tag: ['string'],
  htmlFor: ['string'],
  ariaLabel: ['string'],
  className: ['string'],
  identifiers: ['object'],
  css: ['object', 'string'],
  events: ['object'],
  reference: ['boolean'],
  dimensions: ['object'],
  typography: ['object'],
  fill: ['string', 'object'],
  stroke: ['object'],
  shadow: ['string', 'object', 'array'],
  layout: ['object'],
  behaviour: ['object'],
};

const TEXT_DEFINITION = {
  registry: TEXT_REGISTRY,
  schema: TEXT_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Text',
};

export {
  Text,
  TEXT_REGISTRY,
  TEXT_ATTRIBUTE_SCHEMA,
  TEXT_DEFINITION,
};
