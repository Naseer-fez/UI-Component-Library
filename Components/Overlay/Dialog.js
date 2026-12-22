import { BaseComponent } from '../Core/BaseComponent.js';
import {
  DEFAULT_BEHAVIOUR,
  mergeBehaviour,
  bindInteractiveBehaviour,
} from '../Core/InteractiveBehaviour.js';

/**
 * Raw HTML <dialog> parent component supporting modal/non-modal open & close,
 * backdrop click dismissal, existing <dialog> adoption, and optional behaviour.
 */
class Dialog extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-dialog']
   * @param {object} [options={}]
   */
  constructor(attributes = {}, baseClass = 'fw-dialog', options = {}) {
    super(attributes, baseClass, 'dialog');
    this._fitToContainer = this.attributes.fitToContainer === true;

    this._variantClass = options.shaped ? 'fw-dialog--shaped' : 'fw-dialog--default';
    this._modal = this.attributes.modal !== false;
    this._closeOnBackdrop = this.attributes.closeOnBackdrop !== false;
    this._dimensions = { width: 'auto', height: 'auto' };
    this._behaviour = {
      ...DEFAULT_BEHAVIOUR,
      hoverPull: false,
      clickPress: false,
      hoverScale: 1.01,
    };
    this._rippleTimers = new Set();
    this._clickHoldTimer = null;
    this._clickResetTimer = null;
    this._isHovered = false;
    this._isClicking = false;
    this._activeZone = 'center';

    if (options.wrapContent) {
      this._contentWrap = document.createElement('div');
      this._contentWrap.className = 'fw-dialog__content';
      this.element.appendChild(this._contentWrap);
    } else {
      this._contentWrap = this.element;
    }

    if (this.attributes.returnValue !== undefined) {
      this.setReturnValue(this.attributes.returnValue);
    }

    this.processDimensions(this.attributes.dimensions);
    this.processBehaviour(this.attributes.behaviour);
    this._bindDialogListeners();
    this._applyClasses();

    if (this.attributes.behaviour) {
      bindInteractiveBehaviour(this, { rippleClass: 'fw-dialog__ripple' });
    }

    if (this.attributes.open) {
      this.open(this._modal);
    }
  }

  _bindDialogListeners() {
    this._addManagedListener(this.element, 'click', (e) => {
      if (this._closeOnBackdrop && e.target === this.element && this.isOpen()) {
        this.close();
      }
    });
    this._addManagedListener(this.element, 'close', () => {
      this._syncOpenStateClass();
    });
  }

  _syncOpenStateClass() {
    if (this.isOpen()) {
      this._stateClasses.add('fw-dialog--open');
    } else {
      this._stateClasses.delete('fw-dialog--open');
    }
    this._applyClasses();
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

  /** @returns {boolean} */
  isOpen() {
    return Boolean(this.element.open || this.element.hasAttribute('open'));
  }

  /**
   * Opens the dialog as modal (default) or non-modal.
   * Falls back to setting the `open` attribute in environments without `showModal` (e.g. jsdom).
   * @param {boolean} [modal=this._modal]
   */
  open(modal = this._modal) {
    if (this.isOpen()) return;
    if (modal && typeof this.element.showModal === 'function') {
      try {
        this.element.showModal();
      } catch {
        this.element.setAttribute('open', '');
      }
    } else if (!modal && typeof this.element.show === 'function') {
      try {
        this.element.show();
      } catch {
        this.element.setAttribute('open', '');
      }
    } else {
      this.element.setAttribute('open', '');
    }
    this._syncOpenStateClass();
    this.render();
  }

  /**
   * Closes the dialog and optionally sets `returnValue`.
   * @param {string} [returnValue]
   */
  close(returnValue) {
    if (returnValue !== undefined) {
      this.setReturnValue(returnValue);
    }
    if (typeof this.element.close === 'function') {
      try {
        this.element.close(returnValue !== undefined ? String(returnValue) : undefined);
      } catch {
        this.element.removeAttribute('open');
      }
    } else {
      this.element.removeAttribute('open');
    }
    this._syncOpenStateClass();
  }

  /** @param {boolean} [modal=this._modal] */
  toggle(modal = this._modal) {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open(modal);
    }
  }

  /** @returns {string} */
  getReturnValue() {
    return this.element.returnValue ?? '';
  }

  /** @param {string} [val=''] */
  setReturnValue(val = '') {
    this.element.returnValue = val === null || val === undefined ? '' : String(val);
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
      open: (modal) => {
        this.open(modal);
        return this._activeRef || ref;
      },
      close: (returnValue) => {
        this.close(returnValue);
        return this._activeRef || ref;
      },
      toggle: (modal) => {
        this.toggle(modal);
        return this._activeRef || ref;
      },
      isOpen: () => this.isOpen(),
      getReturnValue: () => this.getReturnValue(),
      setReturnValue: (val = '') => {
        this.setReturnValue(val);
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

export { Dialog };
