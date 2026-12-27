# Image

`UI.createImage(variant, attributes)` — Semantic `<img>` component with full HTML image attributes, existing `<img>` adoption, `objectFit`, and `ShapedImage` clipping. Returns a **`ComponentReference`** by default (pass `reference: true` for the raw DOM element).

## Quick Start

```js
import { UI } from './UI.js';

const avatar = UI.createImage('circle', {
  src: '/images/avatar.png',
  alt: 'User avatar',
  objectFit: 'cover',
  dimensions: { width: 96, height: 96 },
});
```

## Variants / Shapes

- **Named variants:** `default`, `raw`, `img` (raw `<img>` via `Image`)
- **Default variant (when omitted):** `rectangle` (`ShapedImage`, hosts `<img>` inside a `<span>` shape container with CSS radius or SVG `clip-path`)
- **`allowedShapes`:** `'*'` — any shape in `ShapeRegistry` mounts via `ShapedImage`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `src` | `string` | Image source URL |
| `alt` | `string` | Alternative text (defaults to `''`) |
| `width`, `height` | `number \| string` | Native `<img>` HTML `width`/`height` attributes |
| `loading` | `string` | e.g. `'lazy'` or `'eager'` |
| `decoding` | `string` | e.g. `'async'`, `'sync'`, `'auto'` |
| `srcset`, `sizes` | `string` | Responsive image attributes |
| `crossOrigin`, `referrerPolicy`, `fetchPriority` | `string` | Loading/security hints |
| `useMap`, `isMap` | `string \| boolean` | Image map attributes |
| `objectFit`, `objectPosition` | `string` | CSS `object-fit` and `object-position` |
| `href`, `link`, `linkTarget`, `rel` | `string \| object` | Universal `BaseComponent` link options |
| `element` / `target` | `string \| HTMLElement` | Adopt an existing `<img>` element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `dimensions` | `object` | `{ width, height }` CSS sizing |
| `shape`, `fill`, `stroke`, `shadow` | `string \| object` | `ShapedImage` surface and clip options |
| `behaviour` | `object` | Optional hover/click animation config |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `true` to return the raw DOM element |

## Reference Methods

Returns a `ComponentReference` by default (pass `reference: true` for DOM element):

- `getImageElement()` — returns the underlying `HTMLImageElement`.
- `getSrc()` / `setSrc(src)` — reads/updates `src` (setter is chainable).
- `getAlt()` / `setAlt(alt)` — reads/updates `alt` (setter is chainable).
- `setObjectFit(fit)` — updates CSS `object-fit` (chainable).
- `setDimensions(dims)` — updates width/height and re-renders.
- `setBehaviour(behaviour)` — updates hover/click motion.
- Plus `ShapedImage` setters: `setShape(shape)`, `setFill(fill)`, `setStroke(stroke)`, `setShadow(shadow)`.

## Practical Examples

```js
// Adopt an existing <img> and swap src after fetch
const hero = UI.createImage('default', {
  element: '#hero-banner',
  objectFit: 'cover',
});

fetch('/api/hero')
  .then((r) => r.json())
  .then(({ url, caption }) => {
    hero.setSrc(url).setAlt(caption);
  });

// Hexagon-clipped image with stroke
UI.createImage('hexagon', {
  src: '/images/badge.jpg',
  alt: 'Hexagon badge',
  dimensions: { width: 140, height: 140 },
  stroke: { colors: '#6366f1', widths: 3 },
});
```
