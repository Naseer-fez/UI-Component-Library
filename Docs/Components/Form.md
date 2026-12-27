# Form

`UI.createForm(variant, attributes)` — Semantic HTML `<form>` wrapper with `FormData`/value helpers, declarative field composition, and event handlers receiving `(event, values, ref)`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createForm('default', {
  onSubmit: (_e, values) => console.log('Submitted:', values),
  children: [
    { component: 'input', attributes: { name: 'username', label: 'Username', required: true } },
    { component: 'button', variant: 'pill', attributes: { type: 'submit', content: 'Sign In', fill: '#2563eb' } },
  ],
});
```

## Variants

- `default` (default when omitted)

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `action`, `enctype`, `target`, `name`, `acceptCharset`, `autocomplete`, `rel` | `string` | Native HTML `<form>` attributes |
| `method` | `'get' \| 'post' \| 'dialog'` | HTTP/dialog submission method |
| `noValidate` | `boolean` | Disables browser constraint validation |
| `preventDefault` | `boolean` | Calls `e.preventDefault()` on submit (default `true`) |
| `children` / `fields` | `array` | DOM Nodes, `ComponentReference`, or `{ component, variant, attributes }` configs |
| `onSubmit`, `onReset`, `onChange`, `onInput`, `onInvalid` | `function` | Event callbacks invoked with `(event, values, ref)` (`invalid` listens in capture phase) |
| `actions` | `object` | Optional `{ submit, reset, change, input, invalid }` map |
| `tabIndex` | `number` | Tab order |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getFormElement()` — returns the native `<form>`.
- `append(child)` / `addField(child)` — appends a Node, `ComponentReference`, or `{ component, variant, attributes }`.
- `removeField(indexOrChild)` / `getFields()`.
- `on(eventName, handler, options?)` / `off(eventName, handler)` — dynamic listeners receiving `(event, values, ref)`.
- `getFormData()` — returns a `FormData` instance.
- `getValues()` / `setValues(values)` — reads/populates named `<input>`, `<select>`, `<textarea>` controls (handles checkboxes, radios, multi-selects).
- `submit()`, `requestSubmit(submitter?)`, `reset()`.
- `checkValidity()`, `reportValidity()`.

## Practical Examples

```js
// Hydrate a form from fetched data and submit updates
const profileForm = UI.createForm('default', {
  onSubmit: async (_e, values) => {
    await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
  },
  children: [
    { component: 'input', attributes: { name: 'displayName', label: 'Name' } },
    { component: 'textarea', attributes: { name: 'bio', label: 'Bio', rows: 3 } },
    { component: 'button', variant: 'pill', attributes: { type: 'submit', content: 'Save' } },
  ],
  reference: false,
});

fetch('/api/profile')
  .then((r) => r.json())
  .then((data) => profileForm.setValues(data));
```
