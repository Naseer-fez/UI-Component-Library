# Checkbox

`UI.createCheckbox(variant, attributes)` — Native `<input type="checkbox">` supporting single-checkbox mode, option-group mode (`options`), indeterminate state, and `ShapedCheckbox` surfaces. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createCheckbox('rectangle', {
  name: 'terms',
  label: 'I accept the terms and conditions',
  checked: false,
  fill: '#f8fafc',
  stroke: { colors: '#cbd5e1', widths: 1 },
});
```

## Variants / Shapes

- **Named variants:** none (`CHECKBOX_REGISTRY` is empty).
- **Default variant (when omitted):** `rectangle` (`ShapedCheckbox`).
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedCheckbox`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `label` | `string \| object \| Node` | Checkbox label (or group heading when `options` is provided) |
| `options` | `array` | Enables group mode (`role="group"`): strings or `{ value, label, checked, disabled, indeterminate }` |
| `direction` | `'column' \| 'row'` | Layout direction for group mode (default `'column'`) |
| `value` | `string \| number \| boolean \| array` | Single checkbox value |
| `checked` / `defaultChecked` | `boolean` | Initial checked state (single mode) |
| `indeterminate` | `boolean` | Initial indeterminate state (single mode) |
| `name`, `form` | `string` | Native HTML attributes (auto-generated unique `name` if omitted) |
| `disabled`, `readOnly`, `required`, `autofocus` | `boolean` | Native boolean properties |
| `tabIndex` | `number` | Tab order |
| `actions` | `object` | `{ change, focus, blur }` invoked with `(event, ref)` |
| `dimensions`, `typography`, `behaviour` | `object` | Sizing, text styles, and interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedCheckbox` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Auto-fit options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getInputElements()` — returns array of native `<input type="checkbox">` elements.
- `getChecked()` / `setChecked(checked, targetValue?)` — boolean in single mode, array of values in group mode.
- `getValue()` / `setValue(val)` — boolean in single mode, array of values in group mode.
- `setIndeterminate(val, targetValue?)` — sets indeterminate state on single or specific option.
- **Option mutations:** `addOption(option, index?)`, `appendOption(option)`, `deleteOption(indexOrValue)`, `popOption()`, `clearOptions()`, `getOptions()`, `setOptions(options)`.
- **State & validity:** `setDisabled(disabled)`, `focus()`, `blur()`, `checkValidity()`, `reportValidity()`.
- **Styling:** `setShape`, `setFill`, `setStroke`, `setShadow`, `setDimensions`, `setTypography`, `setBehaviour`.

## Practical Examples

```js
// Horizontal checkbox group with live selection readout
const toppings = UI.createCheckbox('rectangle', {
  name: 'toppings',
  label: 'Toppings',
  direction: 'row',
  options: [
    { value: 'cheese', label: 'Cheese', checked: true },
    { value: 'basil', label: 'Basil' },
    { value: 'olives', label: 'Olives' },
  ],
  actions: {
    change: (_e, ref) => console.log('Selected:', ref.getValue()),
  },
  reference: false,
});

toppings.appendOption({ value: 'mushrooms', label: 'Mushrooms' });
```
