# Accordion

`UI.createAccordion(variant, attributes)` — Native HTML `<details>`/`<summary>` wrapper supporting exclusive `name` grouping, disabled state, existing `<details>` adoption, and `ShapedAccordion`. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createAccordion('default', {
  summary: 'What is included?',
  content: 'All shapes, strokes, forms, and layout helpers.',
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `details`
- **`allowedShapes`:** `'*'` — any shape registered in `ShapeRegistry` mounts via `ShapedAccordion`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `summary` | `string \| number` | Text inside `<summary>` |
| `content` | `string \| number \| object \| array` | Accordion body content |
| `open` | `boolean` | Initial expanded state |
| `name` | `string` | Shared native `<details name="...">` for exclusive accordion groups |
| `disabled` | `boolean` | Prevents toggling via `<summary>` click |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<details>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `typography`, `behaviour` | `object \| boolean` | Sizing, text styles, and motion (`behaviour: false` disables) |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedAccordion` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Auto-fit content (default `false`) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `getDetailsElement()` / `getSummaryElement()`.
- `open()` / `close()` / `toggle()` (chainable) and `isOpen()`.
- `getSummary()` / `setSummary(summary)` (chainable).
- `setDisabled(disabled)` (chainable).
- `setDimensions(dims)`, `setBehaviour(behaviour)`.

## Practical Examples

```js
// Exclusive FAQ group using the same `name`
UI.createAccordion('default', { name: 'faq', summary: 'Question 1', content: 'Answer 1', open: true });
UI.createAccordion('default', { name: 'faq', summary: 'Question 2', content: 'Answer 2' });
```
