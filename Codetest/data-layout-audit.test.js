// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import { UI } from '../UI.js';
import { BaseComponent } from '../Components/Core/BaseComponent.js';
import { Shape } from '../Components/Shapes/Shape.js';
import { Button } from '../Components/Button/Button.js';
import { Text } from '../Components/Text/Text.js';

function readCss(relPath) {
  return fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
}

describe('Group 3 + Shared Data & Layout Audit Regressions', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  describe('1. Table & ShapedTable', () => {
    it('renders configured fill & stroke on initial creation and repaints on live setters without dimension change', () => {
      // Pill (CSS mode) initial fill/stroke + live setters at fixed 320x180
      const pillRef = UI.createTable('pill', {
        dimensions: { width: 320, height: 180 },
        fill: '#1e293b',
        stroke: { colors: '#38bdf8', widths: 3 },
        headers: ['Col A', 'Col B'],
        data: [['1', '2']],
      });
      const pillEl = pillRef.getElement();
      expect(pillEl.classList.contains('fw-shape--css')).toBe(true);
      expect(pillEl.style.background).toContain('rgb(30, 41, 59)');
      expect(pillEl.style.border).toContain('3px solid');
      expect(pillEl.style.borderColor).toBe('rgb(56, 189, 248)');

      // Live updates with unchanged dimensions must invalidate cache & repaint
      pillRef.setFill('#dc2626');
      expect(pillEl.style.background).toContain('rgb(220, 38, 38)');

      pillRef.setStroke({ colors: '#22c55e', widths: 4 });
      expect(pillEl.style.border).toContain('4px solid');
      expect(pillEl.style.borderColor).toBe('rgb(34, 197, 94)');

      pillRef.setShadow('0 6px 12px rgba(0, 0, 0, 0.4)');
      expect(pillEl.style.boxShadow).toContain('rgba(0, 0, 0, 0.4)');

      // setShape('hexagon') switches to SVG mode in-place preserving fill/stroke/shadow
      pillRef.setShape('hexagon');
      expect(pillRef.getElement()).toBe(pillEl);
      expect(pillEl.classList.contains('fw-table--hexagon')).toBe(true);
      expect(pillEl.classList.contains('fw-shape--svg')).toBe(true);
      expect(pillEl.querySelector('.fw-shape__fill').getAttribute('fill')).toBe('#dc2626');

      pillRef.destroy();

      // Hexagon (SVG mode) initial fill/stroke + live setters at fixed 300x160
      const hexRef = UI.createTable('hexagon', {
        dimensions: { width: 300, height: 160 },
        fill: '#0f172a',
        stroke: { colors: '#f43f5e', widths: 3 },
        data: [['X', 'Y']],
      });
      const hexEl = hexRef.getElement();
      expect(hexEl.querySelector('.fw-shape__fill').getAttribute('fill')).toBe('#0f172a');
      expect(hexEl.querySelector('.fw-shape__edge').getAttribute('stroke')).toBe('#f43f5e');
      expect(hexEl.querySelector('.fw-shape__edge').getAttribute('stroke-width')).toBe('3');

      hexRef.setFill('#7c3aed');
      expect(hexEl.querySelector('.fw-shape__fill').getAttribute('fill')).toBe('#7c3aed');

      hexRef.setStroke({ colors: '#facc15', widths: 5 });
      expect(hexEl.querySelector('.fw-shape__edge').getAttribute('stroke')).toBe('#facc15');
      expect(hexEl.querySelector('.fw-shape__edge').getAttribute('stroke-width')).toBe('5');

      hexRef.setShadow('0 4px 8px rgba(0, 0, 0, 0.5)');
      expect(hexEl.querySelector('.fw-shape__svg').style.filter).toContain('drop-shadow(');

      hexRef.destroy();
    });

    it('includes _emptyEl in _measureTableContent() and clamps fixed width to narrower parent width', () => {
      const emptyRef = UI.createTable('rectangle', {
        emptyText: 'No records found',
        data: [],
        dimensions: { width: 'auto', height: 'auto' },
      });
      const emptyEl = emptyRef.getElement();
      const emptyMsg = emptyEl.querySelector('.fw-table__empty');
      Object.defineProperty(emptyMsg, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ width: 220, height: 90, top: 0, left: 0, right: 220, bottom: 90 }),
      });
      emptyRef.setData([]);
      expect(parseFloat(emptyEl.style.height)).toBeGreaterThanOrEqual(110);
      emptyRef.destroy();

      const parent = document.createElement('div');
      parent.style.paddingLeft = '10px';
      parent.style.paddingRight = '10px';
      Object.defineProperty(parent, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ width: 220, height: 300, top: 0, left: 0, right: 220, bottom: 300 }),
      });
      document.body.appendChild(parent);

      const wideRef = UI.createTable('hexagon', {
        dimensions: { width: 380, height: 160 },
        data: [['A', 'B']],
      });
      const wideEl = wideRef.getElement();
      parent.appendChild(wideEl);
      wideRef.setData([['A', 'B']]);
      expect(parseFloat(wideEl.style.width)).toBeLessThanOrEqual(200);
      wideRef.destroy();
    });

    it('observes _gridEl/_emptyEl and async stylesheet/font load, and cleans up _roRafId on destroy', () => {
      vi.useFakeTimers();
      let roCallback = null;
      const observedTargets = [];
      const disconnectSpy = vi.fn();
      const origRO = globalThis.ResizeObserver;
      globalThis.ResizeObserver = class MockRO {
        constructor(cb) {
          roCallback = cb;
        }
        observe(target) {
          observedTargets.push(target);
        }
        disconnect() {
          disconnectSpy();
        }
      };

      const link = document.createElement('link');
      link.setAttribute('data-fw-stylesheet', 'table');
      Object.defineProperty(link, 'sheet', { configurable: true, value: null });
      document.head.appendChild(link);

      let resolveFonts;
      const origFonts = document.fonts;
      Object.defineProperty(document, 'fonts', {
        configurable: true,
        value: {
          ready: new Promise((res) => {
            resolveFonts = res;
          }),
        },
      });

      const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
      const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

      try {
        const ref = UI.createTable('rectangle', {
          emptyText: 'Empty',
          data: [['One', 'Two']],
        });
        const el = ref.getElement();
        const gridEl = el.querySelector('.fw-table__grid');
        const emptyEl = el.querySelector('.fw-table__empty');

        expect(observedTargets).toContain(el);
        expect(observedTargets).toContain(gridEl);
        expect(observedTargets).toContain(emptyEl);

        vi.advanceTimersByTime(20);
        const beforeAsyncCount = rafSpy.mock.calls.length;

        // Async stylesheet load triggers scheduled surface render
        link.dispatchEvent(new Event('load'));
        expect(rafSpy.mock.calls.length).toBeGreaterThan(beforeAsyncCount);
        vi.advanceTimersByTime(20);

        // ResizeObserver change on _gridEl schedules rAF; destroy before firing cancels _roRafId
        const beforeRoCount = rafSpy.mock.calls.length;
        roCallback([{ target: gridEl, contentRect: { width: 240, height: 90 } }]);
        expect(rafSpy.mock.calls.length).toBe(beforeRoCount + 1);

        ref.destroy();
        expect(cancelSpy).toHaveBeenCalled();
        expect(disconnectSpy).toHaveBeenCalled();
        resolveFonts?.();
      } finally {
        globalThis.ResizeObserver = origRO;
        if (origFonts !== undefined) {
          Object.defineProperty(document, 'fonts', { configurable: true, value: origFonts });
        } else {
          delete document.fonts;
        }
        link.remove();
      }
    });

    it('applies typography/setTypography to _contentWrap & native table, uses 96px tracks for >=4 cols, clears thead on setHeaders([]), and validates table.css', () => {
      const tableCss = readCss('../Components/Table/table.css');
      expect(tableCss).toMatch(
        /\.fw-table__cell,\s*\.fw-table__header-cell\s*\{[^}]*min-width:\s*0;\s*overflow-wrap:\s*anywhere;\s*word-break:\s*normal;/s
      );

      // 4-column table -> minmax(96px, 1fr) + typography on _contentWrap
      const t4 = UI.createTable('rectangle', {
        headers: ['A', 'B', 'C', 'D'],
        data: [['1', '2', '3', '4']],
        typography: { fontSize: 15, fontFamily: 'Georgia' },
      });
      const el4 = t4.getElement();
      const wrap4 = el4.querySelector('.fw-table__content');
      const grid4 = el4.querySelector('.fw-table__grid');
      expect(grid4.style.gridTemplateColumns).toBe('repeat(4, minmax(96px, 1fr))');
      expect(wrap4.style.fontSize).toBe('15px');
      expect(wrap4.style.fontFamily).toBe('Georgia');

      t4.setTypography({ fontSize: 18, color: '#38bdf8' });
      expect(wrap4.style.fontSize).toBe('18px');
      expect(wrap4.style.color).toBe('rgb(56, 189, 248)');
      t4.destroy();

      // 3-column table -> minmax(0, 1fr)
      const t3 = UI.createTable('rectangle', {
        headers: ['A', 'B', 'C'],
        data: [['1', '2', '3']],
      });
      expect(t3.getElement().querySelector('.fw-table__grid').style.gridTemplateColumns).toBe(
        'repeat(3, minmax(0, 1fr))'
      );
      t3.destroy();

      // Adopted native <table>: setHeaders([]) clears <thead> and typography applies to element
      const host = document.createElement('div');
      host.innerHTML = `
        <table id="legacy-headers-tbl">
          <thead><tr><th>Item</th><th>Qty</th></tr></thead>
          <tbody><tr><td>Pen</td><td>4</td></tr></tbody>
        </table>
      `;
      document.body.appendChild(host);

      const nativeRef = UI.createTable('rectangle', {
        element: '#legacy-headers-tbl',
        typography: { fontSize: 14 },
      });
      const nativeEl = nativeRef.getElement();
      expect(nativeEl.style.fontSize).toBe('14px');
      nativeRef.setTypography({ fontSize: 16 });
      expect(nativeEl.style.fontSize).toBe('16px');

      nativeRef.setHeaders([]);
      expect(nativeEl.querySelector('thead').innerHTML).toBe('');
      expect(nativeEl.querySelectorAll('thead th').length).toBe(0);
      nativeRef.destroy();

      // Combined setTypography + setFill + appendRow preserves explicit typography color and resizes
      const comboRef = UI.createTable('rectangle', {
        dimensions: { width: 320, height: 'auto' },
        fill: '#0f172a',
        typography: { fontSize: 15 },
        headers: ['Name', 'Role'],
        data: [['Alice', 'Admin']],
      });
      const comboEl = comboRef.getElement();
      const comboWrap = comboEl.querySelector('.fw-table__content');
      comboRef.setTypography({ color: '#fde047', fontSize: 16 });
      comboRef.setFill('#1e293b');
      comboRef.appendRow(['Bob', 'User']);
      expect(comboWrap.style.color).toBe('rgb(253, 224, 71)');
      expect(comboWrap.style.fontSize).toBe('16px');
      expect(comboEl.style.background).toContain('rgb(30, 41, 59)');
      expect(comboRef.getRowCount()).toBe(2);
      expect(parseFloat(comboEl.style.height)).toBeGreaterThan(0);
      comboRef.destroy();
    });
  });

  describe('2. List & ShapedList', () => {
    it('destroys _NestedShapeSlot and Text child refs via clearContent() on setItems() and clear()', () => {
      const clearSpy = vi.spyOn(BaseComponent.prototype, 'clearContent');
      const shapeDestroySpy = vi.spyOn(Shape.prototype, 'destroy');
      const textDestroySpy = vi.spyOn(Text.prototype, 'destroy');

      const listRef = UI.createList('unordered', {
        items: [
          { shape: 'pill', fill: '#0ea5e9', content: 'Badge' },
          { content: { variant: 'default', content: 'Rich Text' } },
        ],
      });

      expect(clearSpy).toHaveBeenCalled();
      const shapesBefore = shapeDestroySpy.mock.calls.length;
      const textsBefore = textDestroySpy.mock.calls.length;

      // Replacing items must destroy previously mounted _NestedShapeSlot & Text refs
      listRef.setItems(['Plain Only']);
      expect(shapeDestroySpy.mock.calls.length).toBeGreaterThan(shapesBefore);
      expect(textDestroySpy.mock.calls.length).toBeGreaterThan(textsBefore);

      // Re-add then clear() -> destroys again
      listRef.setItems([{ shape: 'circle', fill: '#22c55e', content: 'Dot' }]);
      const shapesMid = shapeDestroySpy.mock.calls.length;
      listRef.clear();
      expect(shapeDestroySpy.mock.calls.length).toBeGreaterThan(shapesMid);

      listRef.destroy();
    });

    it('cleans up nested { shape, fill } Shape and MutationObserver instances across setItems, appendItem, popItem, and destroy', () => {
      const origMO = globalThis.MutationObserver;
      const activeObservers = new Set();
      globalThis.MutationObserver = class TrackedMO {
        constructor(cb) {
          this._cb = cb;
        }
        observe() {
          activeObservers.add(this);
        }
        disconnect() {
          activeObservers.delete(this);
        }
        takeRecords() {
          return [];
        }
      };

      const shapeDestroySpy = vi.spyOn(Shape.prototype, 'destroy');
      try {
        const listRef = UI.createList('rectangle', {
          items: [
            { shape: 'pill', fill: '#0ea5e9', content: 'A' },
            { shape: 'circle', fill: '#22c55e', content: 'B' },
          ],
        });
        expect(activeObservers.size).toBeGreaterThan(0);

        const d0 = shapeDestroySpy.mock.calls.length;
        listRef.appendItem({ shape: 'pill', fill: '#f59e0b', content: 'C' });
        expect(shapeDestroySpy.mock.calls.length).toBeGreaterThan(d0);

        const d1 = shapeDestroySpy.mock.calls.length;
        listRef.popItem();
        expect(shapeDestroySpy.mock.calls.length).toBeGreaterThan(d1);

        const d2 = shapeDestroySpy.mock.calls.length;
        listRef.setItems([{ shape: 'hexagon', fill: '#6366f1', content: 'D' }]);
        expect(shapeDestroySpy.mock.calls.length).toBeGreaterThan(d2);

        listRef.destroy();
        expect(activeObservers.size).toBe(0);
      } finally {
        globalThis.MutationObserver = origMO;
      }
    });

    it('resizes auto ShapedList on appendItem/popItem, clamps fixed width to narrower parent, and applies fitToContainer & unmounted guard', async () => {
      // 1) Auto resize on appendItem / popItem via _measureShapeContent
      const autoRef = UI.createList('rectangle', {
        dimensions: { width: 'auto', height: 'auto' },
        items: ['One'],
      });
      const autoHost = autoRef.getElement();
      const autoListEl = autoRef.getListElement();
      Object.defineProperty(autoListEl, 'scrollWidth', { configurable: true, get: () => 160 });
      Object.defineProperty(autoListEl, 'scrollHeight', {
        configurable: true,
        get: () => Math.max(40, autoRef.getItemCount() * 45),
      });

      autoRef.appendItem('Two');
      autoRef.appendItem('Three');
      autoRef.appendItem('Four');
      const expandedH = parseFloat(autoHost.style.height);
      expect(expandedH).toBeGreaterThanOrEqual(180);

      autoRef.popItem();
      autoRef.popItem();
      const shrunkH = parseFloat(autoHost.style.height);
      expect(shrunkH).toBeLessThan(expandedH);
      autoRef.destroy();

      // 2) Fixed width (280px) clamped to narrower parent (200px)
      const parent = document.createElement('div');
      parent.style.paddingLeft = '10px';
      parent.style.paddingRight = '10px';
      Object.defineProperty(parent, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ width: 220, height: 300, top: 0, left: 0, right: 220, bottom: 300 }),
      });
      document.body.appendChild(parent);

      const link = document.createElement('link');
      link.setAttribute('data-fw-stylesheet', 'list');
      Object.defineProperty(link, 'sheet', { configurable: true, value: null });
      document.head.appendChild(link);

      const fixedRef = UI.createList('rectangle', {
        dimensions: { width: 280, height: 140 },
        fitToContainer: true,
        typography: { fontSize: '18px' },
        minFontSize: 10,
        items: ['Alpha', 'Beta', 'Gamma', 'Delta'],
      });
      const fixedHost = fixedRef.getElement();
      const fixedWrap = fixedHost.querySelector('.fw-list__content');
      const fixedListEl = fixedRef.getListElement();

      // Overflow separation: _contentWrap overflow: hidden, _listEl overflow-y: auto
      expect(fixedWrap.style.overflow).toBe('hidden');
      expect(fixedListEl.style.overflowY).toBe('auto');

      // Unmounted/zero clientHeight guard clears _lastSurfaceW when clientHeight === 0
      expect(fixedWrap.clientHeight).toBe(0);

      // Mount into narrow parent + give clientHeight and scrollHeight mocks
      parent.appendChild(fixedHost);
      Object.defineProperty(fixedWrap, 'clientHeight', { configurable: true, get: () => 120 });
      Object.defineProperty(fixedListEl, 'scrollHeight', {
        configurable: true,
        get() {
          const fs = parseFloat(fixedListEl.style.fontSize) || 18;
          return fs > 12.5 ? 160 : 95;
        },
      });

      // Async stylesheet load triggers surface render & clamping + fitToContainer tightening
      link.dispatchEvent(new Event('load'));
      expect(parseFloat(fixedHost.style.width)).toBeLessThanOrEqual(200);
      expect(fixedListEl.style.lineHeight).toBe('1.15');
      expect(fixedListEl.style.gap).toBe('2px');
      const fittedFs = parseFloat(fixedListEl.style.fontSize);
      expect(fittedFs).toBeGreaterThanOrEqual(10);
      expect(fittedFs).toBeLessThanOrEqual(12.5);

      fixedRef.destroy();
      link.remove();
    });

    it('fixes list.css shaped selector, item wrapping, light-mode hover, and horizontal/grid divided rules', () => {
      const css = readCss('../Components/List/list.css');
      expect(css).toMatch(/\.fw-list--shaped\s*>\s*\.fw-list__content\s*\{[^}]*overflow:\s*hidden/s);
      expect(css).toMatch(/\.fw-list--shaped\s+\.fw-list\s*\{[^}]*overflow-y:\s*auto/s);
      expect(css).toMatch(
        /\.fw-list__item\s*>\s*\.fw-content-text[\s\S]*\{[^}]*white-space:\s*normal;\s*overflow-wrap:\s*anywhere/s
      );
      expect(css).toMatch(
        /\.fw-list--hoverable\s+\.fw-list__item:hover\s*\{[^}]*rgba\(56,\s*189,\s*248,\s*0\.12\)/s
      );
      expect(css).toMatch(/\.fw-list--horizontal\.fw-list--divided\s+\.fw-list__item\s*\+\s*\.fw-list__item/);
      expect(css).toMatch(/\.fw-list--grid\.fw-list--divided\s+\.fw-list__item/);
    });
  });

  describe('3. Layout (Row & Column)', () => {
    it('calls this.clear() in FlexContainer.validateAndRender() to destroy earlier created owned children when a later child fails', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const btnDestroySpy = vi.spyOn(Button.prototype, 'destroy');
      const textDestroySpy = vi.spyOn(Text.prototype, 'destroy');

      const row = UI.createRow({
        children: [
          { component: 'button', variant: 'rectangle', content: 'Early Btn' },
          'Early Text',
          null,
        ],
      });
      expect(row).toBeNull();
      expect(btnDestroySpy).toHaveBeenCalledTimes(1);
      expect(textDestroySpy).toHaveBeenCalledTimes(1);
      expect(document.body.children.length).toBe(0);

      btnDestroySpy.mockClear();
      textDestroySpy.mockClear();

      const col = UI.createColumn({
        children: [
          { component: 'button', variant: 'pill', content: 'Col Btn' },
          { component: 'text', content: 'Col Text' },
          undefined,
        ],
      });
      expect(col).toBeNull();
      expect(btnDestroySpy).toHaveBeenCalledTimes(1);
      expect(textDestroySpy).toHaveBeenCalledTimes(1);
      expect(document.body.children.length).toBe(0);

      expect(errSpy).toHaveBeenCalledTimes(2);
    });
  });
});
