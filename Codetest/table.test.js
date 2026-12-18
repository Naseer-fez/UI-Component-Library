// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('Table Parent & ShapedTable Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
  });

  it('returns ComponentReference by default and raw DOM element when reference: true', () => {
    const tableRef = UI.createTable('rectangle', {
      headers: ['Name', 'Role'],
      data: [['Alice', 'Admin']],
    });
    expect(tableRef).not.toBeInstanceOf(HTMLElement);
    expect(typeof tableRef.appendRow).toBe('function');
    expect(typeof tableRef.deleteRow).toBe('function');
    expect(typeof tableRef.appendColumn).toBe('function');
    expect(typeof tableRef.deleteColumn).toBe('function');

    const el = tableRef.getElement();
    expect(el).toBeInstanceOf(HTMLElement);
    expect(el.tagName).toBe('DIV');
    expect(el.getAttribute('role')).toBe('table');
    expect(document.body.contains(el)).toBe(true);

    const domOnly = UI.createTable('pill', {
      data: [['X', 'Y']],
      reference: true,
    });
    expect(domOnly).toBeInstanceOf(HTMLElement);
    expect(domOnly.classList.contains('fw-table--pill')).toBe(true);
  });

  it('supports 2D matrix initialization, row/column mutations, and cell updates', () => {
    const t = UI.createTable('hexagon', {
      caption: 'Team Roster',
      headers: ['Name', 'Score'],
      data: [
        ['Alice', 10],
        ['Bob', 20],
      ],
      striped: true,
      bordered: true,
      hoverable: true,
      compact: true,
    });

    expect(t.getRowCount()).toBe(2);
    expect(t.getColumnCount()).toBe(2);
    expect(t.getCell(0, 0).textContent).toBe('Alice');
    expect(t.getCell(1, 1).textContent).toBe('20');

    t.appendRow(['Charlie', 30]);
    expect(t.getRowCount()).toBe(3);
    expect(t.getCell(2, 0).textContent).toBe('Charlie');

    t.insertRow(1, ['Bea', 15]);
    expect(t.getRowCount()).toBe(4);
    expect(t.getCell(1, 0).textContent).toBe('Bea');

    expect(t.deleteRow(1)).toBe(true);
    expect(t.getRowCount()).toBe(3);
    expect(t.getCell(1, 0).textContent).toBe('Bob');

    t.appendColumn(['A+', 'B', 'A'], 'Grade');
    expect(t.getColumnCount()).toBe(3);
    expect(t.getCell(0, 2).textContent).toBe('A+');

    expect(t.deleteColumn(1)).toBe(true);
    expect(t.getColumnCount()).toBe(2);
    expect(t.getCell(0, 1).textContent).toBe('A+');

    t.setCell(0, 1, 'S');
    expect(t.getCell(0, 1).textContent).toBe('S');

    t.destroy();
  });

  it('supports nested components and shaped cells inside the 2D matrix', () => {
    const t = UI.createTable('rectangle', {
      cellShape: 'pill',
      data: [
        [
          { component: 'button', variant: 'pill', content: 'Edit' },
          { component: 'input', variant: 'rectangle', placeholder: 'Enter note' },
        ],
      ],
    });

    const cell0 = t.getCell(0, 0);
    const cell1 = t.getCell(0, 1);
    expect(cell0.querySelector('button.fw-btn')).not.toBeNull();
    expect(cell1.querySelector('input.fw-input__field')).not.toBeNull();

    t.destroy();
  });

  it('adopts an existing <table> in-place without re-mounting and mutates its rows/columns', () => {
    const host = document.createElement('section');
    host.innerHTML = `
      <table id="legacy-tbl" class="custom-legacy">
        <thead><tr><th>Item</th><th>Qty</th></tr></thead>
        <tbody><tr><td>Pen</td><td>4</td></tr></tbody>
      </table>
    `;
    document.body.appendChild(host);

    const t = UI.createTable('rectangle', {
      element: '#legacy-tbl',
    });

    const el = t.getElement();
    expect(el.tagName).toBe('TABLE');
    expect(el.parentElement).toBe(host);
    expect(el.classList.contains('custom-legacy')).toBe(true);
    expect(el.classList.contains('fw-table--native')).toBe(true);
    expect(t.getRowCount()).toBe(1);
    expect(t.getColumnCount()).toBe(2);

    t.appendRow(['Book', '2']);
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(t.getCell(1, 0).textContent).toBe('Book');

    t.deleteRow(0);
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(t.getCell(0, 0).textContent).toBe('Book');

    t.destroy();
  });

  it('rejects missing target selector cleanly via ErrorHandler', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = UI.createTable('rectangle', { element: '#does-not-exist' });
    expect(res).toBeNull();
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });
});
