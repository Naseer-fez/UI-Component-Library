import { Input } from '../Input/Input.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';

const VALID_WRAP_VALUES = new Set(['soft', 'hard', 'off']);
const VALID_RESIZE_VALUES = new Set(['none', 'both', 'horizontal', 'vertical']);

const RESIZE_CURSORS = {
  both: 'nwse-resize',
  horizontal: 'ew-resize',
  vertical: 'ns-resize',
  none: 'default',
};

/**
 * Parent Textarea class extending Input so it inherits all shared input
 * properties while adding <textarea>-specific HTML attributes (rows, cols,
 * wrap, resize, autoResize) and a framework-managed container resize handle
 * controlled by `resizable` (boolean).
 */
class Textarea extends Input {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-textarea']
   */
  constructor(attributes = {}, baseClass = 'fw-textarea') {
    super({ ...attributes, type: 'textarea' }, baseClass);

    this._textareaError = null;
    this._autoResize = Boolean(this.attributes.autoResize);
    this._resizeMode = 'both';
    this._resizable = this._resolveResizable();

    this._resizeHandleEl = document.createElement('span');
    this._resizeHandleEl.className = 'fw-textarea__resize-handle';
    this._resizeHandleEl.setAttribute('aria-hidden', 'true');
    this.element.appendChild(this._resizeHandleEl);

    this._validateTextareaAttributes();
    this._syncTextareaAttributes();
    this._bindContainerResize();

    if (this._autoResize) {
      this._addManagedListener(this._fieldEl, 'input', () => this._applyAutoResize());
    }
  }

  _resolveInputType() {
    return 'textarea';
  }

  _resolveResizable() {
    if (this.attributes.resizable !== undefined) return Boolean(this.attributes.resizable);
    if (this.attributes.containerResizable !== undefined) {
      return Boolean(this.attributes.containerResizable);
    }
    return this.attributes.resize !== 'none';
  }

  _validateTextareaAttributes() {
    if (this.attributes.wrap !== undefined) {
      if (typeof this.attributes.wrap !== 'string' || !VALID_WRAP_VALUES.has(this.attributes.wrap)) {
        this._textareaError = ErrorHandler.fail(
          'Textarea',
          `wrap must be one of: ${Array.from(VALID_WRAP_VALUES).join(', ')}.`
        );
        return;
      }
    }
    if (this.attributes.resize !== undefined) {
      if (
        typeof this.attributes.resize !== 'string' ||
        !VALID_RESIZE_VALUES.has(this.attributes.resize)
      ) {
        this._textareaError = ErrorHandler.fail(
          'Textarea',
          `resize must be one of: ${Array.from(VALID_RESIZE_VALUES).join(', ')}.`
        );
      }
    }
  }

  _syncTextareaAttributes() {
    if (!this._fieldEl) return;

    if (this.attributes.wrap !== undefined && VALID_WRAP_VALUES.has(this.attributes.wrap)) {
      this._fieldEl.wrap = this.attributes.wrap;
    }

    this._resizeMode =
      typeof this.attributes.resize === 'string' && VALID_RESIZE_VALUES.has(this.attributes.resize)
        ? this.attributes.resize
        : 'both';

    // Disable native browser textarea resize so dragging resizes the entire framework container
    this._fieldEl.style.resize = 'none';

    if (this.attributes.rows !== undefined) {
      this._fieldEl.rows = Number(this.attributes.rows);
    }
    if (this.attributes.cols !== undefined) {
      this._fieldEl.cols = Number(this.attributes.cols);
    }

    this._syncResizeHandle();
  }

  _syncResizeHandle() {
    if (!this._resizeHandleEl) return;
    const active = this._resizable && !this._isDisabled && this._resizeMode !== 'none';
    this._resizeHandleEl.style.display = active ? '' : 'none';
    this._resizeHandleEl.style.cursor = RESIZE_CURSORS[this._resizeMode] || 'nwse-resize';
  }

  _bindContainerResize() {
    if (!this._resizeHandleEl) return;

    const startDrag = (startEvent) => {
      if (!this._resizable || this._isDisabled || this._resizeMode === 'none') return;
      startEvent.preventDefault?.();
      startEvent.stopPropagation?.();

      const rect = this.element.getBoundingClientRect?.() || { width: 260, height: 110 };
      const startW = rect.width || parseFloat(this.element.style.width) || 260;
      const startH = rect.height || parseFloat(this.element.style.height) || 110;
      const startX = startEvent.clientX ?? 0;
      const startY = startEvent.clientY ?? 0;

      const onMove = (moveEvent) => {
        const dx = (moveEvent.clientX ?? startX) - startX;
        const dy = (moveEvent.clientY ?? startY) - startY;
        const nextDims = {};
        if (this._resizeMode === 'both' || this._resizeMode === 'horizontal') {
          nextDims.width = Math.max(80, Math.round(startW + dx));
        }
        if (this._resizeMode === 'both' || this._resizeMode === 'vertical') {
          nextDims.height = Math.max(48, Math.round(startH + dy));
        }
        this.processDimensions(nextDims);
        this._onContainerResize?.(nextDims);
      };

      const onUp = () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        }
      };

      if (typeof window !== 'undefined') {
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      }
    };

    this._addManagedListener(this._resizeHandleEl, 'mousedown', startDrag);
    this._addManagedListener(this._resizeHandleEl, 'pointerdown', startDrag);

    // Proximity edge detection so getting close to the resize corner/edge shows the resize cursor
    const isNearResizeZone = (e) => {
      if (!this._resizable || this._isDisabled || this._resizeMode === 'none') return false;
      const rect = this.element.getBoundingClientRect?.();
      if (!rect || !rect.width || !rect.height) return false;
      const threshold = 22;
      const nearRight = rect.right - e.clientX <= threshold && rect.right - e.clientX >= -6;
      const nearBottom = rect.bottom - e.clientY <= threshold && rect.bottom - e.clientY >= -6;
      if (this._resizeMode === 'horizontal') return nearRight;
      if (this._resizeMode === 'vertical') return nearBottom;
      return nearRight && nearBottom;
    };

    this._addManagedListener(this.element, 'mousemove', (e) => {
      if (isNearResizeZone(e)) {
        const cursor = RESIZE_CURSORS[this._resizeMode] || 'nwse-resize';
        this.element.style.cursor = cursor;
        if (this._fieldEl) this._fieldEl.style.cursor = cursor;
      } else {
        this.element.style.cursor = '';
        if (this._fieldEl) this._fieldEl.style.cursor = '';
      }
    });

    this._addManagedListener(this.element, 'mouseleave', () => {
      this.element.style.cursor = '';
      if (this._fieldEl) this._fieldEl.style.cursor = '';
    });

    this._addManagedListener(this.element, 'mousedown', (e) => {
      if (e.target !== this._resizeHandleEl && isNearResizeZone(e)) {
        startDrag(e);
      }
    });
  }

  _applyAutoResize() {
    if (!this._fieldEl || !this._autoResize) return;
    this._fieldEl.style.height = 'auto';
    if (this._fieldEl.scrollHeight > 0) {
      const nextH = Math.max(48, this._fieldEl.scrollHeight);
      this._fieldEl.style.height = `${nextH}px`;
      this.processDimensions({ height: nextH });
      this._onContainerResize?.({ height: nextH });
    }
  }

  validateAndRender() {
    if (this._textareaError) return this._textareaError;
    return super.validateAndRender();
  }

  render() {
    super.render();
    this._syncTextareaAttributes();
    if (this._autoResize) this._applyAutoResize();
  }

  setType() {
    return false;
  }

  setRows(rows) {
    this.attributes.rows = rows;
    if (this._fieldEl) this._fieldEl.rows = Number(rows);
  }

  setCols(cols) {
    this.attributes.cols = cols;
    if (this._fieldEl) this._fieldEl.cols = Number(cols);
  }

  setWrap(wrap) {
    if (typeof wrap !== 'string' || !VALID_WRAP_VALUES.has(wrap)) {
      return ErrorHandler.fail(
        'Textarea.setWrap',
        `wrap must be one of: ${Array.from(VALID_WRAP_VALUES).join(', ')}.`
      );
    }
    this.attributes.wrap = wrap;
    if (this._fieldEl) this._fieldEl.wrap = wrap;
    return null;
  }

  setResize(resize) {
    if (typeof resize !== 'string' || !VALID_RESIZE_VALUES.has(resize)) {
      return ErrorHandler.fail(
        'Textarea.setResize',
        `resize must be one of: ${Array.from(VALID_RESIZE_VALUES).join(', ')}.`
      );
    }
    this.attributes.resize = resize;
    this._resizeMode = resize;
    if (resize === 'none' && this.attributes.resizable === undefined) {
      this._resizable = false;
    }
    this._syncResizeHandle();
    return null;
  }

  setResizable(resizable) {
    this._resizable = Boolean(resizable);
    this.attributes.resizable = this._resizable;
    this._syncResizeHandle();
  }

  isResizable() {
    return this._resizable;
  }

  setMaxLength(maxLength) {
    this.attributes.maxLength = maxLength;
    if (this._fieldEl) this._fieldEl.maxLength = Number(maxLength);
  }

  setMinLength(minLength) {
    this.attributes.minLength = minLength;
    if (this._fieldEl) this._fieldEl.minLength = Number(minLength);
  }

  getTextLength() {
    return this._fieldEl ? this._fieldEl.value.length : 0;
  }

  getReference() {
    return {
      ...super.getReference(),
      getTextareaElement: () => this._fieldEl,
      setRows: (rows) => this.setRows(rows),
      setCols: (cols) => this.setCols(cols),
      setWrap: (wrap) => this.setWrap(wrap),
      setResize: (resize) => this.setResize(resize),
      setResizable: (resizable) => this.setResizable(resizable),
      isResizable: () => this.isResizable(),
      setMaxLength: (len) => this.setMaxLength(len),
      setMinLength: (len) => this.setMinLength(len),
      getTextLength: () => this.getTextLength(),
    };
  }
}

export { Textarea, VALID_WRAP_VALUES, VALID_RESIZE_VALUES };
