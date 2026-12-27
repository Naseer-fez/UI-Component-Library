# Text

`UI.createText(variant, attributes)` — Semantic XSS-safe text element (`<span>` by default) with typography, fill/gradient, stroke, shadow, layout clamping, and auto-fit scaling. Returns a **DOM element** by default (pass `reference: false` for `ComponentReference`).

## Quick Start

```js
import { UI } from './UI.js';

const heading = UI.createText('gradient', {
  tag: 'h1',
  content: 'Hello Framework',
  typography: { fontSize: 36, fontWeight: 700 },
  fill: { stops: ['#38bdf8', '#818cf8', '#ec4899'], angle: 90 },
});
```

## Variants

| Variant | Description |
|---|---|
| `default` | Plain styled text element (default when variant omitted) |
| `gradient` | Linear gradient clipped to text |
| `outline` | Stroked/outlined text using `-webkit-text-stroke` or layered shadow |
| `glow` | Luminous multi-layer glow shadow effect |
| `shimmer` | Animated shimmering text sweep |
| `typewriter` | Animated typewriter text reveal |

Allowed `tag` values: `span`, `p`, `h1`, `h2`, `h3`, `h4`, `h5`, `h6`, `label`.

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `content` / `text` | `string \| number` | Text content assigned via `textContent` (XSS-safe) |
| `tag` | `string` | Semantic HTML tag (default `'span'`) |
| `htmlFor` | `string` | Target control id when `tag: 'label'` |
| `dimensions` | `object` | `{ width, minWidth, maxWidth, height, minHeight, maxHeight }` |
| `typography` | `object` | `{ fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textAlign, textTransform, fontStyle }` |
| `fill` | `string \| object` | Solid color string or `{ color }` / `{ stops, angle }` |
| `stroke` | `object` | `{ width, color, mode: 'stroke' \| 'shadow' \| 'both' }` |
| `shadow` | `string \| object \| array` | CSS string, `{ x, y, blur, color }`, or array of shadow layers |
| `layout` | `object` | `{ wrap, maxLines, ellipsis, whiteSpace, userSelect, width, maxWidth, height, maxHeight }` |
| `behaviour` | `object` | `{ hoverEffect: 'lift'\|'scale'\|'brighten', entranceAnimation: 'fade'\|'slide-up'\|'pop', reducedMotion }` |
| `fitToContainer` | `boolean` | Auto-shrinks font size to fit `dimensions` bounds (default `true`) |
| `minFontSize` | `number` | Lower bound in px for `fitToContainer` (default `10`) |
| `href`, `target`, `rel`, `link`, `download` | `string \| object \| boolean` | Universal `BaseComponent` link attributes |
| `element` | `string \| HTMLElement` | Adopt an existing DOM element |
| `htmlAttributes` / `attrs` | `object` | Arbitrary HTML attributes |
| `identifiers`, `css`, `className`, `ariaLabel`, `events` | `object \| string` | Standard `BaseComponent` options |
| `reference` | `boolean` | Pass `false` to return `ComponentReference` |

## Reference Methods

Pass `reference: false` to receive a `ComponentReference`:

- `setText(text)` / `setContent(content)` — updates `textContent` and re-fits if enabled.
- `setDimensions(dimensions)` — merges dimension constraints and re-fits.
- `setTypography(typography)` — merges typography styles and re-fits.
- `setFill(fill)` — switches solid/gradient fill live.
- `setStroke(stroke)` — updates text stroke/outline.
- `setShadow(shadow)` — updates text shadow.
- `setLayout(layout)` — updates truncation/clamping/whitespace.
- `setBehaviour(behaviour)` — updates hover/entrance effects.
- `setFitToContainer(enabled)` — toggles auto-fit scaling.
- Plus base methods: `getElement()`, `getIdentifiers()`, `setIdentifiers()`, `getCss()`, `setCss()`, `getClass()`, `setClass()`, `destroy()`.

## Practical Examples

```js
// Live update with fitToContainer inside a fixed box
const label = UI.createText('default', {
  content: 'Status: Ready',
  dimensions: { width: 160, height: 32 },
  typography: { fontSize: 18 },
  fitToContainer: true,
  minFontSize: 10,
  reference: false,
});

// Adopt an existing heading in HTML
UI.createText('glow', {
  element: '#hero-title',
  shadow: { blur: 16, color: 'rgba(56,189,248,0.65)' },
});

label.setText('A much longer status message that scales down');
```
