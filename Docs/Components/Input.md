# Input

`UI.createInput(variant, attributes)` — Shape-backed wrapper around a native `<input>` (or delegated `textarea`, `select`, `checkbox`, `radio` when `type` matches) with label/prefix/suffix slots and action callbacks. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createInput('pill', {
  type: 'email',
  name: 'email',
  placeholder: 'you@example.com',
  fill: '#ffffff',
  stroke: { colors: '#cbd5e1', widths: 1 },
  actions: {
    input: (e, ref) => console.log(ref.getValue()),
  },
});
```

## Variants / Shapes

- **Named variants:** none (`INPUT_REGISTRY` is empty).
- **Default variant (when omitted):** `rectangle` (`ShapedInput`).
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedInput`.
- **Delegation:** Passing `type: 'textarea' | 'select' | 'checkbox' | 'radio'` automatically delegates to that component's gateway.
- **Supported `type` values:** `text`, `password`, `email`, `number`, `date`, `time`, `datetime-local`, `month`, `week`, `search`, `tel`, `url`, `color`, `range`, `file`, `checkbox`, `radio`, `hidden`, `button`, `submit`, `reset`, `image`, `textarea`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `type` | `string` | HTML input type (default `'text'`) |
| `value` / `defaultValue` | `string \| number \| boolean` | Initial value |
| `placeholder` | `string` | Placeholder text |
| `label` | `string` | Linked `<label>` text |
| `prefix`, `suffix` | `string \| number \| Node \| ref` | Leading/trailing slot content |
| `showInput` / `inputVisible` | `boolean` | Show/hide the inner input box (default `true`) |
| `name`, `form`, `list`, `autocomplete`, `inputMode`, `pattern`, `accept`, `capture`, `dirname`, `alt`, `src` | `string` | Native HTML input attributes |
| `min`, `max`, `step`, `minLength`, `maxLength`, `rows`, `cols`, `size`, `tabIndex` | `number \| string` | Native constraint/sizing attributes |
| `disabled`, `readOnly`, `required`, `autofocus`, `multiple`, `checked`, `spellcheck` | `boolean` | Native boolean properties |
| `actions` | `object` | `{ input, change, focus, blur, keyDown, keyUp, keyPress, enter, hover }` invoked with `(event, ref)` |
| `dimensions`, `typography`, `behaviour` | `object` | Sizing, text styles, and interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedInput` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Scales font size inside fixed-height shaped containers |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getInputElement()` — returns the native `<input>`/`<textarea>`.
- `getValue()` / `setValue(val)` — reads/sets value (or `checked` for checkbox/radio).
- `getType()` / `setType(type)` — reads/changes input type live.
- `getShowInput()` / `setShowInput(visible)` — toggles inner input box visibility.
- `setDisabled(disabled)` / `setReadOnly(readOnly)` / `setPlaceholder(text)`.
- `focus()`, `blur()`, `select()`, `clear()`.
- `checkValidity()`, `reportValidity()`.
- `setShape(shape)`, `setFill(fill)`, `setStroke(stroke)`, `setShadow(shadow)`, `setDimensions(dims)`, `setTypography(typo)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
// Password input with Enter handler and validation check
const pw = UI.createInput('rectangle', {
  type: 'password',
  label: 'Password',
  placeholder: 'Min 8 characters',
  minLength: 8,
  required: true,
  fill: '#f8fafc',
  stroke: { colors: '#94a3b8', widths: 1 },
  actions: {
    enter: (_e, ref) => {
      if (ref.reportValidity()) console.log('Valid length:', ref.getValue().length);
    },
  },
  reference: false,
});
```
