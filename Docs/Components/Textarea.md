# Textarea

`UI.createTextarea(variant, attributes)` — Multi-line `<textarea>` extending `Input` with `rows`, `cols`, `wrap`, `autoResize`, and a framework-managed container resize handle (`resizable`). Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createTextarea('rectangle', {
  name: 'bio',
  label: 'Bio',
  placeholder: 'Tell us about yourself...',
  rows: 4,
  fill: '#ffffff',
  stroke: { colors: '#cbd5e1', widths: 1 },
});
```

## Variants / Shapes

- **Named variants:** none (`TEXTAREA_REGISTRY` is empty).
- **Default variant (when omitted):** `rectangle` (`ShapedTextarea`).
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedTextarea`.

## Attributes

Inherits all `Input` attributes (`label`, `prefix`, `suffix`, `placeholder`, `value`, `name`, `disabled`, `readOnly`, `required`, `minLength`, `maxLength`, `actions`, `dimensions`, `shape`, `fill`, `stroke`, `shadow`, `typography`, `behaviour`, `fitToContainer`, `minFontSize`, etc.), plus:

| Attribute | Type | Description |
|---|---|---|
| `wrap` | `'soft' \| 'hard' \| 'off'` | Text wrapping mode |
| `resize` | `'none' \| 'both' \| 'horizontal' \| 'vertical'` | Container resize axis (default `'both'`) |
| `resizable` / `containerResizable` | `boolean` | Shows/enables the container resize handle (default `true` unless `resize: 'none'`) |
| `autoResize` | `boolean` | Auto-grows container height as user types |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`. Inherits all `Input` reference methods (except `setType`, which is a no-op returning `false`), plus:

- `getTextareaElement()` — returns the native `<textarea>`.
- `setRows(rows)` / `setCols(cols)`.
- `setWrap(wrap)` — sets `'soft'`, `'hard'`, or `'off'`.
- `setResize(resize)` — sets `'none'`, `'both'`, `'horizontal'`, or `'vertical'`.
- `setResizable(resizable)` / `isResizable()`.
- `setMaxLength(len)` / `setMinLength(len)`.
- `getTextLength()` — returns current character count.

## Practical Examples

```js
// Auto-resizing comment box with live character count
const counter = UI.createText('default', { content: '0 / 280', reference: false });
const notes = UI.createTextarea('rectangle', {
  placeholder: 'Write a note...',
  maxLength: 280,
  autoResize: true,
  resizable: false,
  fill: '#f8fafc',
  stroke: { colors: '#cbd5e1', widths: 1 },
  actions: {
    input: (_e, ref) => counter.setText(`${ref.getTextLength()} / 280`),
  },
  reference: false,
});
```
