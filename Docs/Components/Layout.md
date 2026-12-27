# Layout (Row & Column)

`UI.createRow(variant, attributes)` and `UI.createColumn(variant, attributes)` — Structural flexbox grouping containers (`FlexContainer`) with zero-based child management. Both return a **`ComponentReference`** by default (pass `reference: true` for the raw DOM element).

## Quick Start

```js
import { UI } from './UI.js';

const toolbar = UI.createRow({
  gap: 12,
  align: 'center',
  justify: 'between',
  children: [
    { component: 'text', variant: 'default', tag: 'h2', content: 'Dashboard' },
    { component: 'button', variant: 'pill', content: 'New Item', fill: '#2563eb' },
  ],
});
```

## Variants

- `UI.createRow`: `default`, `row` (omitting variant passes attributes directly as first argument).
- `UI.createColumn`: `default`, `column` (omitting variant passes attributes directly as first argument).

## Attributes

Shared by both `Row` and `Column`:

| Attribute | Type | Description |
|---|---|---|
| `children` / `content` | `array` | DOM Nodes, `ComponentReference`, `{ component, variant, ... }` configs, Text configs, or strings/numbers |
| `attributes` | `object` | Optional nested attributes merged over top-level config |
| `gap` | `number \| string` | Flex gap (numbers become `px`) |
| `align` / `alignItems` | `string` | Shorthand `'start'`, `'end'`, `'center'`, `'stretch'`, `'baseline'` or any CSS value |
| `justify` / `justifyContent` | `string` | Shorthand `'start'`, `'end'`, `'center'`, `'between'`, `'around'`, `'evenly'` or any CSS value |
| `wrap` | `boolean \| string` | `true` (`wrap`), `false` (`nowrap`), `'reverse'` (`wrap-reverse`), or CSS value |
| `reverse` | `boolean` | Adds `--reverse` modifier class (`row-reverse` / `column-reverse`) |
| `dimensions` | `object` | `{ width, height, minWidth, maxWidth, minHeight, maxHeight }` |
| `id`, `style`, `title`, `hidden`, `dir`, `lang`, `tabIndex`, `role` | `string \| number \| boolean` | Standard global HTML attributes (`data-*` and `aria-*` also forwarded) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `true` to return the raw DOM element |

## Reference Methods

Returns a `ComponentReference` by default (pass `reference: true` for DOM element):

- `append(...items)` — appends one or more items (chainable).
- `insert(index, item)` — inserts an item at zero-based `index` (chainable).
- `pop()` — detaches and returns the last item (or `null`).
- `remove(index)` — detaches and returns the item at `index` (or `null`).
- `get(index)` — returns the item at `index` (or `null`).
- `getChildren()` — returns a shallow copy of all mounted child items.
- `clear()` — detaches all children and destroys internally created ones (chainable).
- `count()` / `.length` — number of child items.

## Practical Examples

```js
// Nesting Row inside Column and mutating dynamically
const page = UI.createColumn({
  gap: 16,
  dimensions: { width: '100%', maxWidth: 800 },
  children: [
    {
      component: 'row',
      gap: 8,
      wrap: true,
      children: ['Tag A', 'Tag B'],
    },
  ],
});

const footerRow = UI.createRow({ gap: 8, justify: 'end' });
footerRow.append(
  { component: 'button', variant: 'rectangle', content: 'Cancel' },
  { component: 'button', variant: 'rectangle', content: 'Save', fill: '#2563eb' }
);
page.append(footerRow);
```
