import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

/**
 * Shared parent class for semantic HTML5 landmark components
 * (Nav, Header, Main, Section, Footer).
 * Provides setContent/append/clear, dimensions, and optional InteractiveBehaviour.
 */
class LandmarkBase extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-landmark']
   * @param {string} [tag='section']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, baseClass = 'fw-landmark', tag = 'section', options = {}) {
    super(attributes, baseClass, tag);
    this._fitToContainer = this.attributes.fitToContainer === true;

    this._baseClassName = baseClass;
    this._variantClass = options.shaped ? `${baseClass}--shaped` : `${baseClass}--default`;
    this._dimensions = { width: 'auto', height: 'auto' };
    this._behaviour = {
      ...DEFAULT_BEHAVIOUR,
      hoverPull: false,
      clickPress: false,
      hoverScale: 1.015,
    };
    this._rippleTimers = new Set();
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._isHovered = false;
    this._isClicking = false;
    this._activeZone = 'center';

    if (options.wrapContent) {
      this._contentWrap = document.createElement('div');
      this._contentWrap.className = `${baseClass}__content`;
      this.element.appendChild(this._contentWrap);
    } else {
      this._contentWrap = this.element;
    }

    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._applyClasses();

    if (this.attributes.behaviour) {
      bindInteractiveBehaviour(this, { rippleClass: `${baseClass}__ripple` });
    }
  }

  /** @override */
  _getContentContainer() {
    return this._contentWrap || this.element;
  }

  /** @override */
  processContent(contentValue, slotOptions = {}) {
    return super.processContent(contentValue, {
      container: this._getContentContainer(),
      ...slotOptions,
    });
  }

  /**
   * Appends a DOM Node, ComponentReference, or text string into the landmark container.
   * @param {Node|object|string|number} item
   */
  append(item) {
    if (item === null || item === undefined) return;
    const container = this._getContentContainer();
    if (typeof item === 'object' && typeof item.getElement === 'function') {
      const el = item.getElement();
      if (el) container.appendChild(el);
      return;
    }
    if (typeof Node !== 'undefined' && item instanceof Node) {
      container.appendChild(item);
      return;
    }
    container.appendChild(document.createTextNode(String(item)));
  }

  /** Clears all content and owned child references inside the landmark container. */
  clear() {
    this.clearContent();
    const container = this._getContentContainer();
    const shapeEl = this._shape?.getElement?.();
    for (const child of Array.from(container.childNodes)) {
      if (shapeEl && child === shapeEl) continue;
      if (this._contentWrap && this._contentWrap !== container && child === this._contentWrap) continue;
      child.remove();
    }
    this._contentValue = '';
  }

  processDimensions(override) {
    const incoming = override !== undefined ? override : this.attributes.dimensions;
    if (!incoming || typeof incoming !== 'object') return;
    if (incoming.width !== undefined) {
      this._dimensions.width = incoming.width;
      this.element.style.width =
        typeof incoming.width === 'number' ? `${incoming.width}px` : String(incoming.width);
    }
    if (incoming.height !== undefined) {
      this._dimensions.height = incoming.height;
      this.element.style.height =
        typeof incoming.height === 'number' ? `${incoming.height}px` : String(incoming.height);
    }
  }

  processBehaviour(override) {
    const incoming = override !== undefined ? override : this.attributes.behaviour;
    if (!incoming) return;
    mergeBehaviour(this._behaviour, incoming);
  }

  destroy() {
    clearTimeout(this._clickHoldTimer);
    clearTimeout(this._clickResetTimer);
    for (const id of this._rippleTimers) {
      clearTimeout(id);
    }
    this._rippleTimers.clear();
    super.destroy();
  }

  getReference() {
    const ref = {
      ...super.getReference(),
      append: (item) => {
        this.append(item);
        return this._activeRef || ref;
      },
      clear: () => {
        this.clear();
        return this._activeRef || ref;
      },
      setDimensions: (dims) => {
        this.processDimensions(dims);
        this.render();
      },
      setBehaviour: (behaviour) => this.processBehaviour(behaviour),
    };
    this._activeRef = ref;
    return ref;
  }
}

const LANDMARK_ATTRIBUTE_SCHEMA = {
  content: ['string', 'number', 'object', 'array'],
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
  typography: ['object'],
  behaviour: ['object'],
  fitToContainer: ['boolean'],
  minFontSize: ['number'],
};

function buildLandmarkDefinition(ParentClass, ShapedClass, tag, label) {
  const registry = new Map([
    ['default', ParentClass],
    ['raw', ParentClass],
    [tag, ParentClass],
  ]);
  return {
    registry,
    schema: LANDMARK_ATTRIBUTE_SCHEMA,
    definition: {
      registry,
      schema: LANDMARK_ATTRIBUTE_SCHEMA,
      defaultVariant: 'default',
      label,
      allowedShapes: '*',
      shapeComponentClass: ShapedClass,
    },
  };
}

export { LandmarkBase, LANDMARK_ATTRIBUTE_SCHEMA, buildLandmarkDefinition };
