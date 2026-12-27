# Landmarks (Nav, Header, Main, Section, Footer)

Semantic HTML5 landmark components sharing `LandmarkBase` and `LANDMARK_ATTRIBUTE_SCHEMA`:
- `UI.createNav(variant, attributes)` → `<nav>`
- `UI.createHeader(variant, attributes)` → `<header>`
- `UI.createMain(variant, attributes)` → `<main>`
- `UI.createSection(variant, attributes)` → `<section>`
- `UI.createFooter(variant, attributes)` → `<footer>`

All return a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

UI.createHeader('default', { content: 'My App' });
UI.createNav('default', { ariaLabel: 'Primary', content: 'Links' });
UI.createMain('default', { content: 'Main Content' });
UI.createSection('default', { content: 'Feature Section' });
UI.createFooter('default', { content: '© 2026 My App' });
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, and the tag name (`nav`, `header`, `main`, `section`, `footer`)
- **`allowedShapes`:** `'*'` — any shape registered in `ShapeRegistry` mounts via `ShapedNav`, `ShapedHeader`, `ShapedMain`, `ShapedSection`, or `ShapedFooter`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `content` | `string \| number \| object \| array` | Child content mounted into the landmark |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing semantic landmark element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `typography`, `behaviour` | `object` | Sizing, text styles, and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `Shaped*` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Auto-fit content (default `false`) |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `append(item)` — appends a DOM Node, `ComponentReference`, or text string (chainable).
- `clear()` — clears content and owned child references (chainable).
- `setDimensions(dims)`, `setBehaviour(behaviour)`.
- Plus `BaseComponent` methods (`setContent`, `getElement`, `setCss`, `setIdentifiers`, `destroy`).

## Practical Examples

```js
// Adopt an existing <main> and append a card dynamically
const main = UI.createMain('default', {
  element: 'main',
  reference: false,
});
main.append(UI.createCard('rectangle', { content: 'Loaded section', fill: '#f8fafc' }));
```
