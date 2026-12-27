# Meter

`UI.createMeter(variant, attributes)` — Native HTML `<meter>` wrapper supporting `min`, `max`, `low`, `high`, `optimum`, existing `<meter>` adoption, and `ShapedMeter`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createMeter('default', {
  value: 0.72,
  min: 0,
  max: 1,
  low: 0.25,
  high: 0.75,
  optimum: 0.85,
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `meter`
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedMeter`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `value` | `number` | Current measured value (default `0`, clamped to `[min, max]`) |
| `min` | `number` | Lower bound (default `0`) |
| `max` | `number` | Upper bound (default `1`) |
| `low`, `high`, `optimum` | `number` | Thresholds for optimal/suboptimal/critical styling |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<meter>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `behaviour` | `object` | CSS sizing and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedMeter` surface options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getMeterElement()` — returns the native `<meter>`.
- `getValue()` / `setValue(val)` (chainable).
- `getMin()` / `setMin(min)` (chainable).
- `getMax()` / `setMax(max)` (chainable).
- `setRange({ min, max, low, high, optimum })` (chainable).
- `setDimensions(dims)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
const disk = UI.createMeter('default', {
  min: 0,
  max: 100,
  low: 20,
  high: 80,
  optimum: 30,
  value: 55,
  reference: false,
});
disk.setValue(88);
```
