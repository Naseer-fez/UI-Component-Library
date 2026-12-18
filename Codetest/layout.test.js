// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('Row & Column Layout Components', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('creates Row and Column returning ComponentReference by default and auto-mounts to document.body', () => {
    const row = UI.createRow({
      children: [],
      attributes: { id: 'main-row', gap: 12, align: 'center', justify: 'between' },
    });
    const col = UI.createColumn({
      children: [],
      attributes: { id: 'main-col', gap: '1rem', wrap: true, reverse: true },
    });

    expect(row).not.toBeNull();
    expect(typeof row.append).toBe('function');
    expect(typeof row.pop).toBe('function');
    expect(typeof row.remove).toBe('function');

    const rowEl = row.getElement();
    expect(rowEl.tagName).toBe('DIV');
    expect(rowEl.classList.contains('fw-row')).toBe(true);
    expect(rowEl.classList.contains('fw-layout')).toBe(true);
    expect(rowEl.id).toBe('main-row');
    expect(rowEl.style.gap).toBe('12px');
    expect(rowEl.style.alignItems).toBe('center');
    expect(rowEl.style.justifyContent).toBe('space-between');
    expect(document.body.contains(rowEl)).toBe(true);

    const colEl = col.getElement();
    expect(colEl.classList.contains('fw-column')).toBe(true);
    expect(colEl.classList.contains('fw-column--reverse')).toBe(true);
    expect(colEl.style.gap).toBe('1rem');
    expect(colEl.style.flexWrap).toBe('wrap');
    expect(document.body.contains(colEl)).toBe(true);
  });

  it('supports reference: true inside attributes to return the raw DOM element', () => {
    const el = UI.createRow({
      children: [],
      attributes: { reference: true, className: 'custom-row' },
    });

    expect(el).toBeInstanceOf(HTMLElement);
    expect(el.classList.contains('fw-row')).toBe(true);
    expect(el.classList.contains('custom-row')).toBe(true);
  });

  it('applies HTML global attributes, data-*, aria-*, style/css, dimensions, and events', () => {
    const onClick = vi.fn();
    const row = UI.createRow({
      children: [],
      attributes: {
        title: 'Toolbar',
        dir: 'rtl',
        lang: 'ar',
        role: 'toolbar',
        tabIndex: 0,
        hidden: false,
        'data-section': 'header',
        'aria-label': 'Main actions',
        style: { padding: '8px', backgroundColor: 'rgb(10, 20, 30)' },
        dimensions: { width: 400, minHeight: 48 },
        events: { click: onClick },
      },
    });

    const el = row.getElement();
    expect(el.getAttribute('title')).toBe('Toolbar');
    expect(el.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('lang')).toBe('ar');
    expect(el.getAttribute('role')).toBe('toolbar');
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.hidden).toBe(false);
    expect(el.getAttribute('data-section')).toBe('header');
    expect(el.getAttribute('aria-label')).toBe('Main actions');
    expect(el.style.padding).toBe('8px');
    expect(el.style.width).toBe('400px');
    expect(el.style.minHeight).toBe('48px');

    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);

    row.destroy();
    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('combines HTML nodes, ComponentReferences, DOM-returned components, and declarative configs', () => {
    const nativeDiv = document.createElement('div');
    nativeDiv.textContent = 'Native';

    const btnDom = UI.createButton('rectangle', { content: 'DOM Btn' });
    const btnRef = UI.createButton('pill', { content: 'Ref Btn', reference: false });

    const col = UI.createColumn({
      children: [
        nativeDiv,
        btnDom,
        btnRef,
        { component: 'button', variant: 'square', content: 'Config Btn' },
        {
          component: 'row',
          children: ['Nested Text'],
          attributes: { gap: 4 },
        },
      ],
      attributes: { gap: 8 },
    });

    expect(col.count()).toBe(5);
    expect(col.length).toBe(5);
    expect(col.getElement().children.length).toBe(5);
    expect(col.get(0)).toBe(nativeDiv);
    expect(col.get(1)).toBe(btnDom);
    expect(col.get(2)).toBe(btnRef);
    expect(col.get(3).getElement().tagName).toBe('BUTTON');
    expect(col.get(4).getElement().classList.contains('fw-row')).toBe(true);
  });

  it('supports append (chainable), insert, pop, remove (zero-based), getChildren, and clear', () => {
    const a = document.createElement('span');
    a.textContent = 'A';
    const b = document.createElement('span');
    b.textContent = 'B';
    const c = document.createElement('span');
    c.textContent = 'C';
    const d = document.createElement('span');
    d.textContent = 'D';

    const row = UI.createRow({ children: [a] });
    row.append(b, c).insert(1, d);

    expect(row.getChildren()).toEqual([a, d, b, c]);
    expect(Array.from(row.getElement().children)).toEqual([a, d, b, c]);

    // Zero-based remove
    const removed = row.remove(1);
    expect(removed).toBe(d);
    expect(d.parentNode).toBeNull();
    expect(row.getChildren()).toEqual([a, b, c]);

    // pop
    const popped = row.pop();
    expect(popped).toBe(c);
    expect(c.parentNode).toBeNull();
    expect(row.count()).toBe(2);

    // Out-of-bounds remove returns null
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(row.remove(99)).toBeNull();
    expect(row.remove(-1)).toBeNull();
    errSpy.mockRestore();

    // clear detaches remaining items
    row.clear();
    expect(row.count()).toBe(0);
    expect(row.pop()).toBeNull();
    expect(a.parentNode).toBeNull();
  });

  it('detaches external refs without destroying them on remove/pop, and destroys owned configs on destroy()', () => {
    const externalRef = UI.createButton('rectangle', { content: 'External', reference: false });
    const row = UI.createRow({
      children: [
        externalRef,
        { component: 'button', variant: 'rectangle', content: 'Owned' },
      ],
    });

    const ownedRef = row.get(1);
    const ownedDestroySpy = vi.spyOn(ownedRef, 'destroy');
    const extDestroySpy = vi.spyOn(externalRef, 'destroy');

    const detached = row.remove(0);
    expect(detached).toBe(externalRef);
    expect(extDestroySpy).not.toHaveBeenCalled();

    row.destroy();
    expect(ownedDestroySpy).toHaveBeenCalledTimes(1);
    expect(extDestroySpy).not.toHaveBeenCalled();
  });

  it('fails cleanly via ErrorHandler on invalid children items without mounting', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const row = UI.createRow({ children: [null] });

    expect(row).toBeNull();
    expect(errSpy).toHaveBeenCalled();
    expect(document.body.children.length).toBe(0);
    errSpy.mockRestore();
  });
});
