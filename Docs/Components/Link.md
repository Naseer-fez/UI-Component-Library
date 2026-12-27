# Link

`UI.createLink(variant, attributes)` — Semantic `<a>` component with anchor HTML attributes, existing `<a>` adoption, link chaining, and `ShapedLink` support. Returns a **`ComponentReference`** by default (pass `reference: true` for the raw DOM element).

## Quick Start

```js
import { UI } from './UI.js';

const docsLink = UI.createLink('default', {
  href: 'https://example.com/docs',
  target: '_blank',
  rel: 'noopener noreferrer',
  content: 'Read Docs',
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `a` (raw `<a>` via `Link`)
- **Default variant (when omitted):** `rectangle` (`ShapedLink`)
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedLink`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `href` | `string` | Destination URL |
| `target` | `string \| HTMLElement` | Anchor target (`_self`, `_blank`, `_parent`, `_top`) or element to adopt |
| `linkTarget` | `string` | Explicit anchor `target` when `target` is used for element adoption |
| `rel` | `string` | Link relationship (e.g. `'noopener noreferrer'`) |
| `download` | `boolean \| string` | Enables download attribute (optional filename) |
| `hreflang` | `string` | Language of linked resource |
| `type` | `string` | MIME type hint |
| `referrerPolicy` | `string` | Referrer policy attribute |
| `ping` | `string` | Space-separated ping URLs |
| `link` | `string \| object` | Shorthand URL string or `{ href, target, rel, download }` |
| `underline` | `'none' \| 'hover' \| 'always'` | Underline styling modifier |
| `disabled` | `boolean` | Prevents navigation and sets `aria-disabled="true"` |
| `content` | `string \| number \| object \| array` | Link content (forbids nested `<a>`) |
| `element` | `string \| HTMLElement` | Adopt an existing `<a>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions`, `typography`, `behaviour` | `object` | Sizing, text styles, and optional interactive motion |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedLink` surface options |
| `fitToContainer`, `minFontSize` | `boolean \| number` | Auto-fit content inside shaped bounds |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `true` to return the raw DOM element |

## Reference Methods

Returns a `ComponentReference` by default (pass `reference: true` for DOM element):

- `setDimensions(dims)` — updates width/height and re-renders.
- `setTypography(typo)` — updates typography styles.
- `setBehaviour(behaviour)` — updates interactive motion config.
- `setDisabled(disabled)` / `isDisabled()` — toggles/reads disabled state.
- `getDownload()` / `setDownload(val)` — gets/sets `download` attribute (chainable).
- Plus `BaseComponent` link methods (`setHref`, `setTarget`, `setRel`, `setContent`, etc.) and `ShapedLink` setters (`setShape`, `setFill`, `setStroke`, `setShadow`).

## Practical Examples

```js
// Adopt an existing HTML anchor and chain updates
const navLink = UI.createLink('default', {
  element: '#docs-anchor',
  underline: 'hover',
});
navLink.setDownload('guide.pdf').setDisabled(false);

// Shaped pill link button
UI.createLink('pill', {
  href: '/pricing',
  content: 'View Pricing',
  fill: '#2563eb',
  typography: { color: '#ffffff' },
});
```
