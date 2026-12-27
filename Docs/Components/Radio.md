# Radio

`UI.createRadio(variant, attributes)` — Native `<input type="radio">` supporting single-radio mode, radio-group mode (`options` with `role="radiogroup"`), and `ShapedRadio` surfaces. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createRadio('rectangle', {
  name: 'plan',
  label: 'Choose a Plan',
  options: [
    { value: 'free', label: 'Free', checked: true },
    { value: 'pro', label: 'Pro' },
    { value: 'team', label: 'Team' },
  ],
  fill: '#f8fafc',
  stroke: { colors: '#cbd5e1', widths: 1 },
});
```

## Variants / Shapes

- **Named variants:** none (`RADIO_REGISTRY` is empty).
- **Default variant (when omitted):** `rectangle` (`ShapedRadio`).
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedRadio`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `label` | `string \| object \| Node` | Radio label (or group heading when `options` is provided) |
| `options` | `array` | Enables group mode (`role="radiogroup"`): strings or `{ value, label, checked, disabled }` |
| `direction` | `'column' \| 'row'` | Layout direction for group mode (default `'column'`) |
| `value` | `string \| number \| boolean` | Single radio value |
| `checked` / `defaultChecked` | `boolean` | Initial checked state (single mode) |
| `name`, `form` | `string` | Shared group name (auto-generated if omitted) |
| `disabled`, `readOnly`, `required`, `autofocus` | `boolean` | Native boolean properties |
| `tabIndex` | `number` | Tab order |
| `actions` | `object` | `{ change, focus, blur }` invoked with `(event, ref)` |
| `dimensions`, `typography`, `behaviour` | `object` | Sizing, text styles, and interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedRadio` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Auto-fit options |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getInputElements()` — returns array of native `<input type="radio">` elements.
- `getChecked()` / `setChecked(checked, targetValue?)` — boolean in single mode, array of selected value in group mode.
- `getValue()` / `setValue(val)` — returns selected option value string (or `null`) in group mode; boolean in single mode.
- **Option mutations:** `addOption(option, index?)`, `appendOption(option)`, `deleteOption(indexOrValue)`, `popOption()`, `clearOptions()`, `getOptions()`, `setOptions(options)`.
- **State & validity:** `setDisabled(disabled)`, `focus()`, `blur()`, `checkValidity()`, `reportValidity()`.
- **Styling:** `setShape`, `setFill`, `setStroke`, `setShadow`, `setDimensions`, `setTypography`, `setBehaviour`.

## Practical Examples

```js
// Programmatically selecting a radio option
const theme = UI.createRadio('rectangle', {
  name: 'theme',
  label: 'Theme',
  direction: 'row',
  options: ['light', 'dark', 'system'],
  actions: {
    change: (_e, ref) => document.documentElement.setAttribute('data-theme', ref.getValue()),
  },
  reference: false,
});

theme.setValue('dark');
```
