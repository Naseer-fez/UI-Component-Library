# Dialog

`UI.createDialog(variant, attributes)` — Native HTML `<dialog>` wrapper supporting modal/non-modal open & close, backdrop click dismissal, existing `<dialog>` adoption, and `ShapedDialog`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

const dialog = UI.createDialog('default', {
  content: 'Are you sure you want to continue?',
  reference: false,
});
dialog.open();
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `dialog`
- **`allowedShapes`:** `'*'` — any shape registered in `ShapeRegistry` mounts via `ShapedDialog`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `open` | `boolean` | Opens immediately on creation |
| `modal` | `boolean` | Uses `showModal()` when `true` (default `true`) |
| `closeOnBackdrop` | `boolean` | Closes when clicking the dialog backdrop (default `true`) |
| `returnValue` | `string` | Initial `returnValue` string |
| `content` | `string \| number \| object \| array` | Dialog body content |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<dialog>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `typography`, `behaviour` | `object` | Sizing, text styles, and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedDialog` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Auto-fit content (default `false`) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `open(modal?)` — opens modal or non-modal (chainable).
- `close(returnValue?)` — closes and optionally sets `returnValue` (chainable).
- `toggle(modal?)` — toggles open state (chainable).
- `isOpen()` — returns `boolean`.
- `getReturnValue()` / `setReturnValue(val)` — gets/sets `dialog.returnValue`.
- `setDimensions(dims)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
// Adopt an existing <dialog> and close with a return value
const confirmDlg = UI.createDialog('default', {
  element: '#confirm-dialog',
  closeOnBackdrop: true,
  reference: false,
});
confirmDlg.open();
// later:
confirmDlg.close('confirmed');
```
