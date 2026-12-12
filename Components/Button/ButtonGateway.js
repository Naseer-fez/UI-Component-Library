import { Button } from './Button.js';
import { ShapedButton } from './ShapedButton.js';
import { PizzaButton } from './Pizza/PizzaButton.js';

const BUTTON_REGISTRY = new Map([['pizza', PizzaButton]]);

const BUTTON_ALLOWED_SHAPES = '*';

const BUTTON_ATTRIBUTE_SCHEMA = {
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
  reference: ['boolean'],
  events: ['object'],
  dimensions: ['object'],
  shape: ['string', 'object'],
  fill: ['string', 'object'],
  stroke: ['object'],
  shadow: ['string', 'object'],
  typography: ['object'],
  behaviour: ['object'],
  states: ['object'],
};

const BUTTON_DEFINITION = {
  registry: BUTTON_REGISTRY,
  schema: BUTTON_ATTRIBUTE_SCHEMA,
  defaultVariant: '',
  label: 'Button',
  allowedShapes: BUTTON_ALLOWED_SHAPES,
  shapeComponentClass: ShapedButton,
};

export {
  Button,
  ShapedButton,
  BUTTON_REGISTRY,
  BUTTON_ALLOWED_SHAPES,
  BUTTON_ATTRIBUTE_SCHEMA,
  BUTTON_DEFINITION,
};
