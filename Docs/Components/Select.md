# Select

`UI.createSelect(variant, attributes)` — Wrapper around native `<select>` supporting option objects, `optgroup` grouping, placeholder option, dynamic option mutations, and `ShapedSelect` surfaces. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createSelect('rectangle', {
  name: 'role',
  label: 'Role',
  placeholder: 'Choose a role...',
  options: [
    { value: 'admin', label: 'Admin' },
    { value: 'editor', label: 'Editor' },
    { value: 'viewer', label: 'Viewer' },
  ],
  fill: '#ffffff',
  stroke: { colors: '#cbd5e1', widths: 1 },
});
```

## Variants / Shapes

- **Named variants:** none (`SELECT_REGISTRY` is empty).
- **Default variant (when omitted):** `rectangle` (`ShapedSelect`).
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedSelect`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `options` | `array` | Strings, `{ value, label, disabled, selected, group }`, or `{ label, disabled, options: [...] }` optgroups |
| `value` / `defaultValue` | `string \| string[]` | Initial selected value (array when `multiple: true`) |
| `placeholder` | `string` | Hidden disabled placeholder `<option>` |
| `label` | `string \| object \| Node` | Linked `<label>` (accepts Text config or Node) |
| `name`, `autocomplete`, `form` | `string` | Native HTML `<select>` attributes |
| `multiple`, `disabled`, `required`, `autofocus` | `boolean` | Native boolean properties |
| `size`, `tabIndex` | `number` | Visible rows (`size`) and tab order |
| `actions` | `object` | `{ change, focus, blur }` invoked with `(event, ref)` |
| `dimensions`, `typography`, `behaviour` | `object` | Sizing, text styles, and interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedSelect` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Scales font size inside fixed-height shaped containers |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getSelectElement()` — returns the native `<select>`.
- **Option mutations:** `addOption(option, index?)`, `appendOption(option)`, `deleteOption(indexOrValue)`, `popOption()`, `clearOptions()`, `getOptions()`, `setOptions(options)`.
- **Value & state:** `getValue()`, `setValue(val)`, `getSelectedOptions()`, `setDisabled(disabled)`, `setMultiple(multiple)`, `setSize(size)`, `setRequired(required)`.
- **Focus & validity:** `focus()`, `blur()`, `checkValidity()`, `reportValidity()`.
- **Styling:** `setShape`, `setFill`, `setStroke`, `setShadow`, `setDimensions`, `setTypography`, `setBehaviour`.

## Practical Examples

```js
// Populate options dynamically after fetch
const countrySelect = UI.createSelect('pill', {
  name: 'country',
  placeholder: 'Loading...',
  fill: '#ffffff',
  stroke: { colors: '#94a3b8', widths: 1 },
  reference: false,
});

fetch('/api/countries')
  .then((r) => r.json())
  .then((countries) => {
    countrySelect.setOptions(countries.map((c) => ({ value: c.code, label: c.name })));
    countrySelect.setValue('US');
  });
```
