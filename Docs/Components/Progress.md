# Progress

`UI.createProgress(variant, attributes)` — Native HTML `<progress>` wrapper supporting determinate/indeterminate states, percentage helper, existing `<progress>` adoption, and `ShapedProgress`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createProgress('default', {
  value: 65,
  max: 100,
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `progress`
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedProgress`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `value` | `number \| null` | Current progress value (`null` or omitted for indeterminate) |
| `max` | `number` | Maximum value (default `1`) |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<progress>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `behaviour` | `object` | CSS sizing and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedProgress` surface options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getProgressElement()` — returns the native `<progress>`.
- `getValue()` / `setValue(val)` (clamped to `[0, max]`, chainable).
- `getMax()` / `setMax(max)` (chainable).
- `getPercent()` — returns rounded `0..100` integer or `null` when indeterminate.
- `setDimensions(dims)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
const bar = UI.createProgress('default', {
  value: 0,
  max: 100,
  reference: false,
});
bar.setValue(40);
console.log(bar.getPercent()); // 40
```
