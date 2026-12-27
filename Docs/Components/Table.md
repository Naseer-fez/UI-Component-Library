# Table

`UI.createTable(variant, attributes)` — Matrix-driven CSS Grid table depiction (`role="table"`) or in-place wrapper around an existing `<table>`/`<div>` element, with `ShapedTable` surface support. Returns a **`ComponentReference`** by default (pass `reference: true` for the raw DOM element).

## Quick Start

```js
import { UI } from './UI.js';

const table = UI.createTable('rectangle', {
  headers: ['Name', 'Role', 'Status'],
  data: [
    ['Ada', 'Engineer', 'Active'],
    ['Linus', 'Maintainer', 'Active'],
  ],
  striped: true,
  hoverable: true,
  fill: '#ffffff',
  stroke: { colors: '#cbd5e1', widths: 1 },
});
```

## Variants / Shapes

- **Named variants:** none (`TABLE_REGISTRY` is empty).
- **Default variant (when omitted):** `rectangle` (`ShapedTable`).
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts onto non-native `<table>` hosts (native adopted `<table>` skips the SVG shape wrapper).

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `data` / `rows` | `array` | 2D array of rows; cells can be primitives, Nodes, `ComponentReference`, `{ component, variant, ... }`, or cell config `{ content, shape, fill, stroke, colSpan, rowSpan, align, css }` |
| `headers` | `array` | Column header labels or descriptors |
| `caption` | `string` | Optional table caption |
| `emptyText` | `string` | Message shown when `data` is empty |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<table>` or `[role="table"]` element |
| `striped` | `boolean` | Alternating row styling |
| `bordered` | `boolean` | Cell borders (default `true`) |
| `hoverable` | `boolean` | Row hover highlight |
| `compact` | `boolean` | Reduced cell padding |
| `colWidths`, `rowHeights` | `array` | Per-column CSS widths / per-row min-heights |
| `gap`, `cellPadding` | `number \| string` | Grid gap and cell padding |
| `cellShape`, `cellFill`, `cellStroke` | `string \| object` | Default shaped-card styling applied to data cells |
| `dimensions`, `typography` | `object` | Container size and text styling |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedTable` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Scales cell padding/font when constrained (default `true`, min `10`) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `true` to return the raw DOM element |

## Reference Methods

Returns a `ComponentReference` by default (pass `reference: true` for DOM element):

- **Row mutations:** `appendRow(rowData)`, `insertRow(index, rowData)`, `deleteRow(index)`, `getRow(rowIndex)`, `getRowCount()`.
- **Column mutations:** `appendColumn(colData, header)`, `insertColumn(index, colData, header)`, `deleteColumn(index)`, `getColumn(colIndex)`, `getColumnCount()`.
- **Cell & matrix:** `getCell(rowIndex, colIndex)`, `setCell(rowIndex, colIndex, value)`, `getData()`, `setData(matrix)`, `setHeaders(headers)`, `clear()`.
- **Styling:** `setDimensions(dims)`, `setTypography(typo)`, plus `ShapedTable` setters `setShape(shape)`, `setFill(fill)`, `setStroke(stroke)`, `setShadow(shadow)`.

## Practical Examples

```js
// Adopt an existing HTML <table> and mutate after fetch
const usersTable = UI.createTable('rectangle', {
  element: '#users-table',
});

fetch('/api/users')
  .then((r) => r.json())
  .then((rows) => {
    usersTable.setData(rows.map((u) => [u.name, u.email]));
    usersTable.appendColumn(rows.map((u) => u.active ? 'Yes' : 'No'), 'Active');
  });
```
