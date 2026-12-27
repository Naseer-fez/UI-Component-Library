# Canvas

`UI.createCanvas(variant, attributes)` — Native HTML `<canvas>` wrapper with `getContext()`, `clear()`, `toDataURL()`, existing `<canvas>` adoption, and `ShapedCanvas`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

const canvas = UI.createCanvas('default', {
  width: 300,
  height: 150,
  reference: false,
});
const ctx = canvas.getContext('2d');
if (ctx) ctx.fillRect(20, 20, 100, 60);
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `canvas`
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedCanvas`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `width`, `height` | `number` | Native `<canvas>` backing buffer size |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<canvas>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `behaviour` | `object` | CSS sizing and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedCanvas` surface options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getCanvasElement()` — returns the native `<canvas>`.
- `getContext(contextId = '2d', options?)` — returns the rendering context (or `null`).
- `clear()` — clears the 2D canvas (chainable).
- `toDataURL(type = 'image/png', quality?)` — exports image data URL.
- `setSize(width, height)` — updates backing buffer dimensions (chainable).
- `setDimensions(dims)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
const drawPad = UI.createCanvas('default', {
  element: '#sketch-canvas',
  reference: false,
});
drawPad.setSize(400, 240).clear();
```
