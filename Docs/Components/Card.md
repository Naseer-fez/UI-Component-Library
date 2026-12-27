# Card

`UI.createCard(variant, attributes)` — Semantic `<div>` container with Button interaction parity, 5-point slots (`top`, `left`, `center`, `right`, `bottom`), layouts, nesting, and `ShapedCard` support. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createCard('rectangle', {
  fill: '#ffffff',
  stroke: { colors: '#cbd5e1', widths: 1 },
  shadow: '0 4px 12px rgba(15,23,42,0.08)',
  slot: {
    top: { variant: 'default', tag: 'h3', content: 'Project Alpha' },
    center: 'Active deployment running on edge nodes.',
    bottom: 'Updated 2m ago',
  },
});
```

## Variants / Shapes

- **Named variants:** `card`, `mega` (`MegaCard`, defaults to `rectangle` shape or `attributes.shape`)
- **Default variant (when omitted):** `rectangle`
- **`allowedShapes`:** `'*'` — supports all shapes in `ShapeRegistry` including card-specific shapes (`paper`, `oil`, `3dsquare`, `cloud`, `halfbox`) via `ShapedCard`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `content` / `text` | `string \| object \| array` | Text, Text config, Shape config, nested Card config, DOM Node, `ComponentReference`, or array |
| `slot` / `slots` | `object` | 5-point placement: `{ top, left, center, right, bottom }` |
| `layout` | `object` | `{ direction: 'top-bottom' \| 'left-right' \| 'right-left' \| 'ballot', gap }` |
| `icon`, `iconPosition`, `badge` | `string \| number \| Node` | Optional icon and badge slots (same as `Button`) |
| `interactive` | `boolean` | Enables `role="button"` and keyboard activation (auto-enabled by `click`, `toggle`, or `pressed`) |
| `disabled`, `loading`, `pressed`, `toggle` | `boolean` | Same state parity as `Button` |
| `dimensions` | `object` | `{ width, height }` (default `'auto'`) |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedCard` surface options |
| `typography` | `object` | Typography styles applied to the card |
| `behaviour` | `object` | Interactive motion (`hoverPull`, `clickPress`, `tilt3d`, `ripple`); cascades to nested shapes/cards |
| `states` | `object` | Visual overrides for `{ hover, active, selected }` |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Auto-fit nested text inside safe bounds (default `true`, min `10`) |
| `href`, `target`, `rel`, `link` | `string \| object` | Universal clickable link support (sets `role="link"` when non-interactive) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `setText(text)` / `setContent(content)` — updates card body content.
- `setLayout(layout)` — updates layout `direction` / `gap`.
- `setSlot(slot)` / `setSlots(slots)` — merges and updates 5-point slots live.
- `setIcon(icon, position = 'left')` / `setBadge(badge)` — updates icon or badge.
- `setLoading(loading)` / `setDisabled(disabled)` / `setPressed(pressed)` — updates states.
- `setBehaviour(behaviour)` / `setTypography(typography)` — updates behaviour or typography.
- `setShape(shape)`, `setFill(fill)`, `setStroke(stroke)`, `setShadow(shadow)`, `setDimensions(dimensions)` — live `ShapedCard` updates.
- `getShapeMode()` — returns `'css'` or `'svg'`.

## Practical Examples

```js
// Clickable nested Card-in-Card with PaperShape
const cardRef = UI.createCard('paper', {
  fill: '#fffbeb',
  stroke: { colors: '#92400e', widths: 2 },
  dimensions: { width: 320, height: 'auto' },
  interactive: true,
  events: { click: () => console.log('Card opened') },
  slot: {
    left: { shape: 'circle', fill: '#f59e0b', content: 'A', dimensions: { width: 44, height: 44 } },
    center: {
      component: 'card',
      shape: 'halfbox',
      fill: '#fef3c7',
      content: 'Nested summary card',
    },
  },
  reference: false,
});

cardRef.setBadge('New');
```
