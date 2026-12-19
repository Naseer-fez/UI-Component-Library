import { Form } from './Form.js';

const FORM_REGISTRY = new Map([['default', Form]]);

const FORM_ATTRIBUTE_SCHEMA = {
  action: ['string'],
  method: ['string'],
  enctype: ['string'],
  target: ['string'],
  name: ['string'],
  acceptCharset: ['string'],
  autocomplete: ['string'],
  rel: ['string'],
  noValidate: ['boolean'],
  preventDefault: ['boolean'],
  children: ['array'],
  fields: ['array'],
  onSubmit: ['function'],
  onReset: ['function'],
  onChange: ['function'],
  onInput: ['function'],
  onInvalid: ['function'],
  tabIndex: ['number'],
  ariaLabel: ['string'],
  className: ['string'],
  identifiers: ['object'],
  css: ['object', 'string'],
  reference: ['boolean'],
  events: ['object'],
  actions: ['object'],
};

const FORM_DEFINITION = {
  registry: FORM_REGISTRY,
  schema: FORM_ATTRIBUTE_SCHEMA,
  defaultVariant: 'default',
  label: 'Form',
};

export { Form, FORM_REGISTRY, FORM_ATTRIBUTE_SCHEMA, FORM_DEFINITION };
