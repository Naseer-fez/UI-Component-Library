import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';
import { applyTypographyStyles } from '../Core/InteractiveBehaviour.js';

/**
 * Resolves an existing DOM element from either an HTMLElement or CSS selector string.
 * @param {unknown} target
 * @returns {{ element: HTMLElement|null, error: string|null }}
 */
function resolveExistingElement(target) {
  if (target === undefined || target === null) {
    return { element: null, error: null };
  }
  if (typeof target === 'string') {
    const selector = target.trim();
    if (!selector) {
      return { element: null, error: 'Table target selector must be a non-empty string.' };
    }
    const found = typeof document !== 'undefined' ? document.querySelector(selector) : null;
    if (!found) {
      return { element: null, error: `Table target selector "${selector}" did not match any element.` };
    }
    return { element: found, error: null };
  }
  if (typeof Node !== 'undefined' && target instanceof Node && target.nodeType === 1) {
    return { element: target, error: null };
  }
  return { element: null, error: 'Table element/target must be an HTMLElement or CSS selector.' };
}

/**
 * Checks whether a value is a declarative component descriptor object (e.g. `{ component: 'button', ... }`).
 * @param {unknown} val
 * @returns {boolean}
 */
function isComponentDescriptor(val) {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  if (typeof Node !== 'undefined' && val instanceof Node) return false;
  if (typeof val.getElement === 'function') return false;
  return typeof val.component === 'string' && val.component.trim().length > 0;
}

/**
 * Checks whether a value is a per-cell configuration object (`{ content, shape?, fill?, ... }`).
 * @param {unknown} val
 * @returns {boolean}
 */
function isCellConfig(val) {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  if (typeof Node !== 'undefined' && val instanceof Node) return false;
  if (typeof val.getElement === 'function') return false;
  if (isComponentDescriptor(val)) return false;
  return (
    val.content !== undefined ||
    val.shape !== undefined ||
    val.fill !== undefined ||
    val.stroke !== undefined ||
    val.colSpan !== undefined ||
    val.rowSpan !== undefined ||
    val.align !== undefined ||
    val.css !== undefined
  );
}

/**
 * Parent Table class representing a shape-capable, matrix-driven table depiction
 * (CSS Grid with `role="table"`) OR an in-place reference wrapper around an
 * existing `<table>` / `<div>` element.
 */
class Table extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-table']
   */
  constructor(attributes = {}, baseClass = 'fw-table') {
    const safeAttrs = attributes && typeof attributes === 'object' ? { ...attributes } : {};
    const targetInput = safeAttrs.element !== undefined ? safeAttrs.element : safeAttrs.target;
    const { element: existingEl, error: targetError } = resolveExistingElement(targetInput);

    super(safeAttrs, baseClass, existingEl || 'div');

    this._initError = targetError ? ErrorHandler.fail('Table', targetError) : null;
    this._isNativeTable =
      this._adoptedExistingElement &&
      typeof this.element.tagName === 'string' &&
      this.element.tagName.toUpperCase() === 'TABLE';

    this._headers = [];
    this._data = [];
    this._rowElements = [];
    this._cellElements = [];
    this._headerElements = [];
    this._cellOwnedRefs = [];
    this._dimensions = { width: 'auto', height: 'auto' };
    this._typography = {};

    if (this._isNativeTable) {
      this._stateClasses.add('fw-table--native');
    } else if (!this._adoptedExistingElement) {
      this.element.setAttribute('role', 'table');
    }

    if (this.attributes.striped) this._stateClasses.add('fw-table--striped');
    if (this.attributes.bordered !== false) this._stateClasses.add('fw-table--bordered');
    if (this.attributes.hoverable) this._stateClasses.add('fw-table--hoverable');
    if (this.attributes.compact) this._stateClasses.add('fw-table--compact');
    this._applyClasses();

    if (this._adoptedExistingElement) {
      this._indexAdoptedTable();
    } else {
      this._contentWrap = document.createElement('div');
      this._contentWrap.className = 'fw-table__content';

      this._captionEl = document.createElement('div');
      this._captionEl.className = 'fw-table__caption';
      this._captionEl.style.display = 'none';

      this._gridEl = document.createElement('div');
      this._gridEl.className = 'fw-table__grid';
      this._gridEl.setAttribute('role', 'rowgroup');

      this._emptyEl = document.createElement('div');
      this._emptyEl.className = 'fw-table__empty';
      this._emptyEl.style.display = 'none';

      this._contentWrap.appendChild(this._captionEl);
      this._contentWrap.appendChild(this._gridEl);
      this._contentWrap.appendChild(this._emptyEl);
      this.element.appendChild(this._contentWrap);
    }

    this._initFromAttributes();
  }

  /**
   * Initializes headers and 2D matrix data from attributes (or adopted DOM).
   */
  _initFromAttributes() {
    if (Array.isArray(this.attributes.headers)) {
      this._headers = [...this.attributes.headers];
    }
    const matrix = Array.isArray(this.attributes.data)
      ? this.attributes.data
      : Array.isArray(this.attributes.rows)
        ? this.attributes.rows
        : null;

    if (matrix) {
      this._data = matrix.map((row) => (Array.isArray(row) ? [...row] : [row]));
    }

    if (this.attributes.dimensions) {
      this.processDimensions(this.attributes.dimensions);
    }
    if (this.attributes.typography) {
      this.processTypography(this.attributes.typography);
    }
  }

  /**
   * Indexes an adopted existing <table> or grid <div> into internal headers/data/DOM refs.
   */
  _indexAdoptedTable() {
    if (this._isNativeTable) {
      const theadRows = Array.from(this.element.querySelectorAll('thead tr'));
      if (theadRows.length > 0) {
        const headerCells = Array.from(theadRows[0].children);
        this._headerElements = headerCells;
        this._headers = headerCells.map((el) => el.textContent ?? '');
      }
      const bodyRows = Array.from(this.element.querySelectorAll('tbody tr'));
      const fallbackRows =
        bodyRows.length > 0
          ? bodyRows
          : Array.from(this.element.querySelectorAll('tr')).filter((tr) => !theadRows.includes(tr));

      this._rowElements = fallbackRows;
      this._cellElements = fallbackRows.map((tr) => Array.from(tr.children));
      this._data = this._cellElements.map((cells) => cells.map((c) => c.textContent ?? ''));
      return;
    }

    const rows = Array.from(this.element.querySelectorAll('[role="row"]'));
    this._rowElements = rows;
    this._cellElements = [];
    this._data = [];
    for (const row of rows) {
      const cells = Array.from(row.children);
      const isHeaderRow = cells.length > 0 && cells.every((c) => c.getAttribute('role') === 'columnheader');
      if (isHeaderRow && this._headers.length === 0) {
        this._headerElements = cells;
        this._headers = cells.map((c) => c.textContent ?? '');
      } else {
        this._cellElements.push(cells);
        this._data.push(cells.map((c) => c.textContent ?? ''));
      }
    }
  }

  validateAndRender() {
    if (this._initError) return this._initError;

    const matrixInput =
      this.attributes.data !== undefined ? this.attributes.data : this.attributes.rows;
    if (matrixInput !== undefined && !Array.isArray(matrixInput)) {
      return ErrorHandler.fail('Table', 'data/rows must be a 2D array.');
    }
    if (this.attributes.headers !== undefined && !Array.isArray(this.attributes.headers)) {
      return ErrorHandler.fail('Table', 'headers must be an array.');
    }

    this.render();
    return null;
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

  processTypography(override) {
    const incoming = override !== undefined ? override : this.attributes.typography;
    if (!incoming || typeof incoming !== 'object') return;
    this._typography = { ...this._typography, ...incoming };
    applyTypographyStyles(this._contentWrap || this.element, this._typography);
  }

  /**
   * Computes total column count across headers and all data rows.
   * @returns {number}
   */
  getColumnCount() {
    let max = this._headers.length;
    for (const row of this._data) {
      if (Array.isArray(row) && row.length > max) max = row.length;
    }
    return max;
  }

  /**
   * Returns current number of data rows.
   * @returns {number}
   */
  getRowCount() {
    return this._data.length;
  }

  /**
   * Releases any child components created by previous cell renders.
   */
  _destroyCellChildren() {
    for (const ref of this._cellOwnedRefs) {
      if (ref && typeof ref.destroy === 'function') {
        ref.destroy();
      }
    }
    this._cellOwnedRefs = [];
  }

  /**
   * Populates a single cell DOM element from primitive, Node, ComponentReference,
   * declarative `{ component, variant, ... }` config, or shaped cell config.
   * @param {HTMLElement} cellEl
   * @param {unknown} rawVal
   * @param {boolean} [isHeader=false]
   */
  _populateCell(cellEl, rawVal, isHeader = false) {
    let value = rawVal;
    const cellShape = this.attributes.cellShape;
    const cellFill = this.attributes.cellFill;
    const cellStroke = this.attributes.cellStroke;

    const resolveCellValue = (val) => {
      if (isComponentDescriptor(val)) {
        const { component, variant = '', ...rest } = val;
        const childRef = this.createChild(component, variant, rest);
        if (childRef) {
          this._cellOwnedRefs.push(childRef);
          return childRef.getElement();
        }
      }
      return val;
    };

    if (isCellConfig(rawVal)) {
      if (rawVal.align) {
        cellEl.style.justifyContent =
          rawVal.align === 'center' ? 'center' : rawVal.align === 'right' ? 'flex-end' : 'flex-start';
        cellEl.style.textAlign = rawVal.align;
      }
      if (rawVal.colSpan > 1 && !this._isNativeTable) {
        cellEl.style.gridColumn = `span ${rawVal.colSpan}`;
      } else if (rawVal.colSpan > 1 && this._isNativeTable) {
        cellEl.colSpan = rawVal.colSpan;
      }
      if (rawVal.rowSpan > 1 && !this._isNativeTable) {
        cellEl.style.gridRow = `span ${rawVal.rowSpan}`;
      } else if (rawVal.rowSpan > 1 && this._isNativeTable) {
        cellEl.rowSpan = rawVal.rowSpan;
      }
      if (rawVal.className) {
        cellEl.classList.add(...String(rawVal.className).trim().split(/\s+/));
      }
      if (rawVal.css && typeof rawVal.css === 'object') {
        Object.assign(cellEl.style, rawVal.css);
      }

      const resolvedContent = resolveCellValue(rawVal.content);
      const effectiveShape = rawVal.shape || cellShape;
      if (effectiveShape && !this._isNativeTable) {
        const shapeName =
          typeof effectiveShape === 'string' ? effectiveShape : effectiveShape.type || 'rectangle';
        const childRef = this.createChild('card', shapeName, {
          content: resolvedContent ?? '',
          shape: typeof effectiveShape === 'object' ? effectiveShape : undefined,
          fill: rawVal.fill ?? cellFill,
          stroke: rawVal.stroke ?? cellStroke,
          shadow: rawVal.shadow,
          dimensions: rawVal.dimensions || { width: '100%', height: 'auto' },
          interactive: false,
        });
        if (childRef) {
          this._cellOwnedRefs.push(childRef);
          cellEl.appendChild(childRef.getElement());
          return;
        }
      }
      value = resolvedContent;
    } else if (cellShape && !this._isNativeTable && !isHeader) {
      const resolvedContent = resolveCellValue(rawVal);
      const shapeName = typeof cellShape === 'string' ? cellShape : cellShape.type || 'rectangle';
      const childRef = this.createChild('card', shapeName, {
        content: resolvedContent ?? '',
        shape: typeof cellShape === 'object' ? cellShape : undefined,
        fill: cellFill,
        stroke: cellStroke,
        dimensions: { width: '100%', height: 'auto' },
        interactive: false,
      });
      if (childRef) {
        this._cellOwnedRefs.push(childRef);
        cellEl.appendChild(childRef.getElement());
        return;
      }
    }

    if (value === null || value === undefined) {
      cellEl.textContent = '';
      return;
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      cellEl.textContent = String(value);
      return;
    }
    if (typeof Node !== 'undefined' && value instanceof Node) {
      cellEl.appendChild(value);
      return;
    }
    if (typeof value.getElement === 'function') {
      const el = value.getElement();
      if (el) cellEl.appendChild(el);
      return;
    }
    if (isComponentDescriptor(value)) {
      const { component, variant = '', ...rest } = value;
      const childRef = this.createChild(component, variant, rest);
      if (childRef) {
        this._cellOwnedRefs.push(childRef);
        cellEl.appendChild(childRef.getElement());
        return;
      }
    }
    cellEl.textContent = String(value);
  }

  /**
   * Renders the table DOM (CSS Grid depiction or adopted native table).
   */
  render() {
    if (this._adoptedExistingElement && this._isNativeTable) {
      this._renderNativeTable();
      return;
    }

    if (!this._gridEl) return;

    this._destroyCellChildren();
    this._gridEl.innerHTML = '';
    this._rowElements = [];
    this._cellElements = [];
    this._headerElements = [];

    if (this._captionEl) {
      if (typeof this.attributes.caption === 'string' && this.attributes.caption.trim()) {
        this._captionEl.textContent = this.attributes.caption.trim();
        this._captionEl.style.display = '';
      } else {
        this._captionEl.style.display = 'none';
      }
    }

    const colCount = this.getColumnCount();
    if (colCount > 0) {
      if (Array.isArray(this.attributes.colWidths) && this.attributes.colWidths.length > 0) {
        const tracks = Array.from({ length: colCount }, (_, i) => {
          const w = this.attributes.colWidths[i];
          if (typeof w === 'number') return `${w}px`;
          return w || 'minmax(0, 1fr)';
        });
        this._gridEl.style.gridTemplateColumns = tracks.join(' ');
      } else {
        this._gridEl.style.gridTemplateColumns = `repeat(${colCount}, minmax(0, 1fr))`;
      }
    } else {
      this._gridEl.style.gridTemplateColumns = '';
    }

    if (this.attributes.gap !== undefined) {
      this._gridEl.style.gap =
        typeof this.attributes.gap === 'number'
          ? `${this.attributes.gap}px`
          : String(this.attributes.gap);
    }

    const cellPad =
      this.attributes.cellPadding !== undefined
        ? typeof this.attributes.cellPadding === 'number'
          ? `${this.attributes.cellPadding}px`
          : String(this.attributes.cellPadding)
        : null;

    if (this._headers.length > 0) {
      const headerRow = document.createElement('div');
      headerRow.className = 'fw-table__row fw-table__row--header';
      headerRow.setAttribute('role', 'row');
      for (let c = 0; c < colCount; c++) {
        const th = document.createElement('div');
        th.className = 'fw-table__header-cell';
        th.setAttribute('role', 'columnheader');
        if (cellPad) th.style.padding = cellPad;
        this._populateCell(th, this._headers[c] ?? '', true);
        headerRow.appendChild(th);
        this._headerElements.push(th);
      }
      this._gridEl.appendChild(headerRow);
    }

    if (this._data.length === 0 && this._emptyEl) {
      if (typeof this.attributes.emptyText === 'string' && this.attributes.emptyText) {
        this._emptyEl.textContent = this.attributes.emptyText;
        this._emptyEl.style.display = '';
      } else {
        this._emptyEl.style.display = 'none';
      }
    } else if (this._emptyEl) {
      this._emptyEl.style.display = 'none';
    }

    for (let r = 0; r < this._data.length; r++) {
      const rowData = this._data[r] || [];
      const rowEl = document.createElement('div');
      rowEl.className = 'fw-table__row';
      rowEl.setAttribute('role', 'row');
      const rowCells = [];

      for (let c = 0; c < colCount; c++) {
        const td = document.createElement('div');
        td.className =
          r % 2 === 1 ? 'fw-table__cell fw-table__cell--even-row' : 'fw-table__cell';
        td.setAttribute('role', 'cell');
        if (cellPad) td.style.padding = cellPad;
        if (Array.isArray(this.attributes.rowHeights) && this.attributes.rowHeights[r] !== undefined) {
          const rh = this.attributes.rowHeights[r];
          td.style.minHeight = typeof rh === 'number' ? `${rh}px` : String(rh);
        }
        this._populateCell(td, rowData[c] ?? '', false);
        rowEl.appendChild(td);
        rowCells.push(td);
      }

      this._gridEl.appendChild(rowEl);
      this._rowElements.push(rowEl);
      this._cellElements.push(rowCells);
    }
  }

  /**
   * Synchronizes mutations on an adopted native <table> element.
   */
  _renderNativeTable() {
    this._destroyCellChildren();
    const colCount = this.getColumnCount();

    let tbody = this.element.querySelector('tbody');
    if (!tbody) {
      tbody = document.createElement('tbody');
      this.element.appendChild(tbody);
    }
    tbody.innerHTML = '';

    if (this._headers.length > 0) {
      let thead = this.element.querySelector('thead');
      if (!thead) {
        thead = document.createElement('thead');
        this.element.insertBefore(thead, tbody);
      }
      thead.innerHTML = '';
      const tr = document.createElement('tr');
      this._headerElements = [];
      for (let c = 0; c < colCount; c++) {
        const th = document.createElement('th');
        this._populateCell(th, this._headers[c] ?? '', true);
        tr.appendChild(th);
        this._headerElements.push(th);
      }
      thead.appendChild(tr);
    }

    this._rowElements = [];
    this._cellElements = [];
    for (let r = 0; r < this._data.length; r++) {
      const rowData = this._data[r] || [];
      const tr = document.createElement('tr');
      const cells = [];
      for (let c = 0; c < colCount; c++) {
        const td = document.createElement('td');
        this._populateCell(td, rowData[c] ?? '', false);
        tr.appendChild(td);
        cells.push(td);
      }
      tbody.appendChild(tr);
      this._rowElements.push(tr);
      this._cellElements.push(cells);
    }
  }

  /**
   * Appends a row to the end of the table.
   * @param {Array} [rowData=[]]
   */
  appendRow(rowData = []) {
    this._data.push(Array.isArray(rowData) ? [...rowData] : [rowData]);
    this.render();
    return this.getRowCount() - 1;
  }

  /**
   * Inserts a row at the given index.
   * @param {number} index
   * @param {Array} [rowData=[]]
   */
  insertRow(index, rowData = []) {
    const idx = Math.max(0, Math.min(Number(index) || 0, this._data.length));
    this._data.splice(idx, 0, Array.isArray(rowData) ? [...rowData] : [rowData]);
    this.render();
    return idx;
  }

  /**
   * Deletes a row at the given index.
   * @param {number} index
   * @returns {boolean}
   */
  deleteRow(index) {
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= this._data.length) return false;
    this._data.splice(idx, 1);
    this.render();
    return true;
  }

  /**
   * Appends a new column to all rows (and optionally headers).
   * @param {Array} [colData=[]]
   * @param {unknown} [header=undefined]
   */
  appendColumn(colData = [], header = undefined) {
    const colIdx = this.getColumnCount();
    return this.insertColumn(colIdx, colData, header);
  }

  /**
   * Inserts a column at `index` across headers and all rows.
   * @param {number} index
   * @param {Array} [colData=[]]
   * @param {unknown} [header=undefined]
   */
  insertColumn(index, colData = [], header = undefined) {
    const colCount = this.getColumnCount();
    const idx = Math.max(0, Math.min(Number(index) || 0, colCount));

    if (this._headers.length > 0 || header !== undefined) {
      while (this._headers.length < colCount) this._headers.push('');
      this._headers.splice(idx, 0, header ?? '');
    }

    for (let r = 0; r < this._data.length; r++) {
      const row = this._data[r];
      while (row.length < colCount) row.push('');
      row.splice(idx, 0, Array.isArray(colData) ? (colData[r] ?? '') : '');
    }

    this.render();
    return idx;
  }

  /**
   * Deletes a column at `index` across headers and all rows.
   * @param {number} index
   * @returns {boolean}
   */
  deleteColumn(index) {
    const idx = Number(index);
    const colCount = this.getColumnCount();
    if (!Number.isInteger(idx) || idx < 0 || idx >= colCount) return false;

    if (idx < this._headers.length) {
      this._headers.splice(idx, 1);
    }
    for (const row of this._data) {
      if (idx < row.length) {
        row.splice(idx, 1);
      }
    }

    this.render();
    return true;
  }

  /**
   * Returns the cell DOM element at `(rowIndex, colIndex)` or `null`.
   * @param {number} rowIndex
   * @param {number} colIndex
   * @returns {HTMLElement|null}
   */
  getCell(rowIndex, colIndex) {
    return this._cellElements[rowIndex]?.[colIndex] ?? null;
  }

  /**
   * Updates a single cell's value and re-renders.
   * @param {number} rowIndex
   * @param {number} colIndex
   * @param {unknown} value
   * @returns {boolean}
   */
  setCell(rowIndex, colIndex, value) {
    if (rowIndex < 0 || colIndex < 0 || rowIndex >= this._data.length) return false;
    while (this._data[rowIndex].length <= colIndex) {
      this._data[rowIndex].push('');
    }
    this._data[rowIndex][colIndex] = value;
    this.render();
    return true;
  }

  getRow(rowIndex) {
    return this._data[rowIndex] ? [...this._data[rowIndex]] : null;
  }

  getColumn(colIndex) {
    if (colIndex < 0 || colIndex >= this.getColumnCount()) return null;
    return this._data.map((row) => row[colIndex] ?? '');
  }

  getData() {
    return this._data.map((row) => [...row]);
  }

  setData(matrix = []) {
    if (!Array.isArray(matrix)) return;
    this._data = matrix.map((row) => (Array.isArray(row) ? [...row] : [row]));
    this.render();
  }

  setHeaders(headers = []) {
    if (!Array.isArray(headers)) return;
    this._headers = [...headers];
    this.render();
  }

  clear() {
    this._data = [];
    this.render();
  }

  destroy() {
    this._destroyCellChildren();
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      appendRow: (rowData) => this.appendRow(rowData),
      insertRow: (index, rowData) => this.insertRow(index, rowData),
      deleteRow: (index) => this.deleteRow(index),
      appendColumn: (colData, header) => this.appendColumn(colData, header),
      insertColumn: (index, colData, header) => this.insertColumn(index, colData, header),
      deleteColumn: (index) => this.deleteColumn(index),
      getCell: (rowIndex, colIndex) => this.getCell(rowIndex, colIndex),
      setCell: (rowIndex, colIndex, value) => this.setCell(rowIndex, colIndex, value),
      getRow: (rowIndex) => this.getRow(rowIndex),
      getColumn: (colIndex) => this.getColumn(colIndex),
      getData: () => this.getData(),
      setData: (matrix) => this.setData(matrix),
      setHeaders: (headers) => this.setHeaders(headers),
      getRowCount: () => this.getRowCount(),
      getColumnCount: () => this.getColumnCount(),
      clear: () => this.clear(),
      setDimensions: (dims) => {
        this.processDimensions(dims);
        this.render();
      },
      setTypography: (typo) => this.processTypography(typo),
    };
  }
}

export { Table };
