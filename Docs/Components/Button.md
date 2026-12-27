# Button

`UI.createButton(variant, attributes)` — Interactive `<button>` backed by `ShapedButton` for any registered shape, plus the `pizza` preset (`PizzaButton`). Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createButton('pill', {
  content: 'Save Changes',
  fill: '#2563eb',
  typography: { color: '#ffffff', fontWeight: 600 },
  events: { click: () => console.log('Saved!') },
});
```

## Variants / Shapes

- **Named variants:** `pizza` (`PizzaButton`, pre-bound to `PizzaShape`)
- **`allowedShapes`:** `'*'` — any shape registered in `ShapeRegistry` (e.g. `rectangle`, `pill`, `circle`, `square`, `oval`, `triangle`, `pentagon`, `hexagon`, `octagon`, `star`, `paper`, `oil`, `3dsquare`, `cloud`, `halfbox`, or custom shapes) mounts via `ShapedButton`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `content` / `text` | `string \| object \| array` | Label text, Text config, Shape config, DOM Node, `ComponentReference`, or array |
| `icon` | `string \| Node` | Leading or trailing icon (safe `textContent` or DOM Node) |
| `iconPosition` | `'left' \| 'right'` | Icon placement relative to label (default `'left'`) |
| `badge` | `string \| number` | Inline/corner badge text |
| `type` | `'button' \| 'submit' \| 'reset'` | Native button type (default `'button'`) |
| `disabled` | `boolean` | Disables interaction |
| `loading` | `boolean` | Shows spinner, sets `aria-busy="true"`, and disables button |
| `pressed` | `boolean` | Selected/pressed state (`aria-pressed`) |
| `toggle` | `boolean` | Enables toggle `aria-pressed` semantics |
| `dimensions` | `object` | `{ width, height }` (default `'auto'`) |
| `shape` | `string \| object` | Shape name or `{ type, cornerRadius, angle, ... }` |
| `fill` | `string \| object` | Solid color or gradient/glass/shimmer/spotlight fill config |
| `stroke` | `string \| object \| Stroke` | Border stroke config or `UI.createStroke(...)` instance |
| `shadow` | `string \| object` | CSS shadow string or `{ value }` |
| `typography` | `object` | Typography styles applied to the button |
| `behaviour` | `object` | Interactive motion (`hoverPull`, `clickPress`, `tilt3d`, `ripple`, `reducedMotion`) |
| `states` | `object` | Visual overrides for `{ hover, active, selected }` |
| `fitToContainer` | `boolean` | Auto-scales nested text to fit safe shape bounds (default `true`) |
| `minFontSize` | `number` | Minimum font size in px for auto-fit (default `10`) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `setText(text)` / `setContent(content)` — updates button label/content.
- `setIcon(icon, position = 'left')` — sets or clears icon.
- `setBadge(badge)` — sets or clears badge.
- `setLoading(loading)` — toggles loading spinner and disabled state.
- `setDisabled(disabled)` — toggles disabled state.
- `setPressed(pressed)` — toggles pressed/selected state and `aria-pressed`.
- `setBehaviour(behaviour)` — updates motion/ripple behaviour.
- `setTypography(typography)` — updates typography.
- `setShape(shape)`, `setFill(fill)`, `setStroke(stroke)`, `setShadow(shadow)`, `setDimensions(dimensions)` — live `ShapedButton` updates.
- `getShapeMode()` — returns `'css'` or `'svg'`.

## Practical Examples

```js
// Async loading state with ComponentReference
const submitBtn = UI.createButton('rectangle', {
  content: 'Deploy',
  icon: '🚀',
  fill: '#0f172a',
  typography: { color: '#ffffff' },
  reference: false,
  events: {
    click: async () => {
      submitBtn.setLoading(true);
      await fetch('/api/deploy', { method: 'POST' });
      submitBtn.setLoading(false);
      submitBtn.setText('Deployed');
    },
  },
});

// Pizza preset with per-edge stroke colors
UI.createButton('pizza', {
  content: 'Order',
  dimensions: { width: 160, height: 140 },
  fill: { stops: ['#fb923c', '#ef4444'], angle: 180 },
  stroke: { colors: ['#b45309', '#f59e0b', '#b45309'], widths: 3 },
});
```
