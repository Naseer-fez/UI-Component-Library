import { Card } from './Card.js';
import { ShapedCard } from './ShapedCard.js';

/**
 * Mega/Card-in-Card preset defaulting to a customizable rectangular surface.
 */
class MegaCard extends ShapedCard {
  constructor(attributes = {}) {
    const shapeName =
      typeof attributes?.shape === 'string'
        ? attributes.shape
        : typeof attributes?.shape?.type === 'string'
          ? attributes.shape.type
          : 'rectangle';
    super(attributes, shapeName, { allowedShapes: '*', baseClass: 'fw-card' });
  }
}

const CARD_REGISTRY = new Map([
  ['card', MegaCard],
  ['mega', MegaCard],
]);

const CARD_ALLOWED_SHAPES = '*';

const CARD_ATTRIBUTE_SCHEMA = {
  content: ['string', 'object', 'array'],
  text: ['string', 'object', 'array'],
  icon: ['string', 'object'],
  iconPosition: ['string'],
  badge: ['string', 'number'],
  ariaLabel: ['string'],
  className: ['string'],
  identifiers: ['object'],
  css: ['object', 'string'],
  disabled: ['boolean'],
  loading: ['boolean'],
  pressed: ['boolean'],
  toggle: ['boolean'],
  interactive: ['boolean'],
  reference: ['boolean'],
  events: ['object'],
  dimensions: ['object'],
  shape: ['string', 'object'],
  fill: ['string', 'object'],
  stroke: ['string', 'object'],
  shadow: ['string', 'object'],
  typography: ['object'],
  behaviour: ['object'],
  states: ['object'],
  layout: ['object'],
  slot: ['object'],
  slots: ['object'],
  fitToContainer: ['boolean'],
  minFontSize: ['number'],
};

const CARD_DEFINITION = {
  registry: CARD_REGISTRY,
  schema: CARD_ATTRIBUTE_SCHEMA,
  defaultVariant: 'rectangle',
  label: 'Card',
  allowedShapes: CARD_ALLOWED_SHAPES,
  shapeComponentClass: ShapedCard,
};

export {
  Card,
  ShapedCard,
  MegaCard,
  CARD_REGISTRY,
  CARD_ALLOWED_SHAPES,
  CARD_ATTRIBUTE_SCHEMA,
  CARD_DEFINITION,
};
