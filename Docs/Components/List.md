# List

`UI.createList(variant, attributes)` — Semantic `<ul>` / `<ol>` component with array mutations, declarative component items, per-item shapes/links, and `ShapedList` boundary scaling. Returns a **`ComponentReference`** by default (pass `reference: true` for the raw DOM element).

## Quick Start

```js
import { UI } from './UI.js';

const todoList = UI.createList('rectangle', {
  items: ['Ship docs', 'Run tests', 'Tag release'],
  fill: '#ffffff',
  stroke: { colors: '#cbd5e1', widths: 1 },
  divided: true,
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `unordered`, `ul` (`<ul>`), `ordered`, `ol` (`<ol>`)
- **Default variant (when omitted):** `rectangle` (`ShapedList`, wraps `<ul>`/`<ol>` inside a `<div>` shape host)
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedList`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `items` | `array` | Strings, numbers, Nodes, `ComponentReference`, `{ component, variant, ... }`, or item config `{ content, shape, fill, stroke, shadow, css, className, href, target, rel, value, htmlAttributes }` |
| `ordered` | `boolean` | Renders `<ol>` instead of `<ul>` |
| `tag` | `string` | `'ul'` or `'ol'` |
| `type`, `start`, `reversed` | `string \| number \| boolean` | Native `<ol>` attributes |
| `marker` | `string` | CSS `list-style-type` |
| `layout` | `'vertical' \| 'horizontal' \| 'grid'` | List layout direction (default `'vertical'`) |
| `columns` | `number` | Column count when `layout: 'grid'` |
| `gap` | `number \| string` | Gap between items |
| `emptyText` | `string` | Message shown when `items` is empty |
| `hoverable`, `divided`, `compact` | `boolean` | Visual modifier flags |
| `itemShape`, `itemFill`, `itemStroke`, `itemPadding`, `itemCss` | `string \| object \| number` | Default styling applied to each `<li>` |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<ul>` or `<ol>` element |
| `dimensions`, `typography` | `object` | Sizing and text styles |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedList` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Scales font size and line-height inside fixed-height `ShapedList` (default `true`, min `10`) |
| `href`, `link`, `linkTarget`, `rel` | `string \| object` | Universal `BaseComponent` link options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `true` to return the raw DOM element |

## Reference Methods

Returns a `ComponentReference` by default (pass `reference: true` for DOM element):

- **Array mutations:** `appendItem(item)`, `prependItem(item)`, `insertItem(index, item)`, `deleteItem(index)`, `popItem()`, `shiftItem()`, `clear()`.
- **Accessors:** `getItem(index)`, `setItem(index, value)`, `getItems()`, `setItems(items)`, `getItemCount()`, `getItemElement(index)`, `getListElement()`.
- **Styling:** `setDimensions(dims)`, `setTypography(typo)`, plus `ShapedList` setters `setShape(shape)`, `setFill(fill)`, `setStroke(stroke)`, `setShadow(shadow)`.

## Practical Examples

```js
// Ordered list with mixed component items and live mutation
const list = UI.createList('ordered', {
  start: 1,
  items: [
    'Plain text item',
    { content: 'Linked doc', href: '/docs' },
    { component: 'button', variant: 'pill', content: 'Action', fill: '#2563eb' },
  ],
});

list.appendItem('Added dynamically');
list.prependItem('First priority');
```
