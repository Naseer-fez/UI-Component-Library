import { Banner } from './Banner.js';
import {
  SuccessBanner,
  FailureBanner,
  PendingBanner,
  PauseBanner,
} from './BannerVariants.js';

const BANNER_REGISTRY = new Map([
  ['success', SuccessBanner],
  ['failure', FailureBanner],
  ['pending', PendingBanner],
  ['pause', PauseBanner],
]);

const BANNER_ATTRIBUTE_SCHEMA = {
  content: ['string', 'object', 'array'],
  text: ['string', 'object', 'array'],
  theme: ['string'],
  animation: ['string', 'object'],
  closable: ['boolean'],
  onClose: ['function'],
  ariaLabel: ['string'],
  className: ['string'],
  identifiers: ['object'],
  css: ['object', 'string'],
  disabled: ['boolean'],
  interactive: ['boolean'],
  reference: ['boolean'],
  events: ['object'],
  dimensions: ['object'],
  behaviour: ['object'],
};

const BANNER_DEFINITION = {
  registry: BANNER_REGISTRY,
  schema: BANNER_ATTRIBUTE_SCHEMA,
  defaultVariant: 'success',
  label: 'Banner',
};

export {
  Banner,
  SuccessBanner,
  FailureBanner,
  PendingBanner,
  PauseBanner,
  BANNER_REGISTRY,
  BANNER_ATTRIBUTE_SCHEMA,
  BANNER_DEFINITION,
};
