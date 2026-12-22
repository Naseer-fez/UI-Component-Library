import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

/**
 * Raw HTML <details>/<summary> Accordion parent component supporting open/close/toggle,
 * exclusive group `name`, disabled state, existing <details> adoption, and hover/click behaviour.
 */
class Accordion extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-accordion']
   * @param {object} [options={}]
   * @param {boolean} [options.wrapHost=false] - Used by ShapedAccordion to wrap <details> in a <div>.
   */
  constructor(attributes = {}, baseClass = 'fw-accordion', options = {}) {
    const useHost = Boolean(options.wrapHost);
    super(attributes, useHost ? `${baseClass}-host` : baseClass, useHost ? 'div' : 'details');
    this._fitToContainer = this.attributes.fitToContainer === true;

    this._isWrappedHost = useHost;
    this._variantClass = useHost ? 'fw-accordion-host--shaped' : 'fw-accordion--default';
    this._disabled = Boolean(this.attributes.disabled);
    this._dimensions = { width: 'auto', height: 'auto' };
    this._behaviour = {
      ...DEFAULT_BEHAVIOUR,
      hoverPull: true,
      clickPress: false,
      hoverScale: 1.015,
      maxShiftX: 6,
      maxShiftY: 4,
    };
    this._rippleTimers = new Set();
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._isHovered = false;
    this._isClicking = false;
    this._activeZone = 'center';

    if (useHost) {
      this._contentWrap = document.createElement('div');
      this._contentWrap.className = 'fw-accordion__content';
      this.element.appendChild(this._contentWrap);

      this._detailsEl = document.createElement('details');
      this._detailsEl.className = 'fw-accordion';
      this._contentWrap.appendChild(this._detailsEl);
    } else {
      this._detailsEl = this.element;
    }

    const existingSummary = this._detailsEl.querySelector('summary');
    if (existingSummary) {
      this._summaryEl = existingSummary;
      this._summaryEl.classList.add('fw-accordion__summary');
    } else {
      this._summaryEl = document.createElement('summary');
      this._summaryEl.className = 'fw-accordion__summary';
      this._detailsEl.insertBefore(this._summaryEl, this._detailsEl.firstChild);
    }

    const existingBody = this._detailsEl.querySelector('.fw-accordion__body');
    if (existingBody) {
      this._bodyEl = existingBody;
    } else {
      this._bodyEl = document.createElement('div');
      this._bodyEl.className = 'fw-accordion__body';
      this._detailsEl.appendChild(this._bodyEl);
    }

    if (this.attributes.summary !== undefined) {
      this.setSummary(this.attributes.summary);
    }
    if (typeof this.attributes.name === 'string' && this.attributes.name.trim()) {
      this._detailsEl.setAttribute('name', this.attributes.name.trim());
    }
    if (this.attributes.open) {
      this.open();
    }

    this._syncDisabledState();
    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._bindAccordionListeners();
    this._applyClasses();

    if (this.attributes.behaviour !== false) {
      bindInteractiveBehaviour(this, {
        rippleClass: 'fw-accordion__ripple',
        isDisabled: () => this._disabled,
      });
    }
  }

  _bindAccordionListeners() {
    this._addManagedListener(this._summaryEl, 'click', (e) => {
      if (this._disabled) {
        e.preventDefault();
      }
    });
    this._addManagedListener(this._detailsEl, 'toggle', () => {
      this._syncOpenStateClass();
      this.render();
    });
  }

  _syncOpenStateClass() {
    if (this.isOpen()) {
      this._stateClasses.add('fw-accordion--open');
    } else {
      this._stateClasses.delete('fw-accordion--open');
    }
    this._applyClasses();
  }

  _syncDisabledState() {
    const cls = this._isWrappedHost ? 'fw-accordion-host--disabled' : 'fw-accordion--disabled';
    if (this._disabled) {
      this._stateClasses.add(cls);
      this._summaryEl.setAttribute('aria-disabled', 'true');
    } else {
      this._stateClasses.delete(cls);
      this._summaryEl.removeAttribute('aria-disabled');
    }
    this._applyClasses();
  }

  /** @override */
  _getContentContainer() {
    return this._bodyEl;
  }

  /** @override */
  processContent(contentValue, slotOptions = {}) {
    return super.processContent(contentValue, {
      container: this._getContentContainer(),
      ...slotOptions,
    });
  }

  /** @returns {HTMLDetailsElement} */
  getDetailsElement() {
    return this._detailsEl;
  }

  /** @returns {HTMLElement} */
  getSummaryElement() {
    return this._summaryEl;
  }

  /** @returns {boolean} */
  isOpen() {
    return Boolean(this._detailsEl.open || this._detailsEl.hasAttribute('open'));
  }

  open() {
    if (this._disabled) return;
    this._detailsEl.open = true;
    this._detailsEl.setAttribute('open', '');
    this._syncOpenStateClass();
    this.render();
  }

  close() {
    this._detailsEl.open = false;
    this._detailsEl.removeAttribute('open');
    this._syncOpenStateClass();
    this.render();
  }

  toggle() {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  /** @returns {string} */
  getSummary() {
    return this._summaryEl.textContent ?? '';
  }

  /** @param {string|number} [summary=''] */
  setSummary(summary = '') {
    this._summaryEl.textContent =
      summary === null || summary === undefined ? '' : String(summary);
  }

  /** @param {boolean} disabled */
  setDisabled(disabled) {
    this._disabled = Boolean(disabled);
    this._syncDisabledState();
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
      getDetailsElement: () => this.getDetailsElement(),
      getSummaryElement: () => this.getSummaryElement(),
      open: () => {
        this.open();
        return this._activeRef || ref;
      },
      close: () => {
        this.close();
        return this._activeRef || ref;
      },
      toggle: () => {
        this.toggle();
        return this._activeRef || ref;
      },
      isOpen: () => this.isOpen(),
      getSummary: () => this.getSummary(),
      setSummary: (summary = '') => {
        this.setSummary(summary);
        return this._activeRef || ref;
      },
      setDisabled: (disabled) => {
        this.setDisabled(disabled);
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

export { Accordion };
