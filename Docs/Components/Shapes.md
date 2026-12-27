# Shapes

Shared parametric surface system managed by `ShapeRegistry` for CSS and SVG rendering of shaped components (`UI.getShapes()`, `UI.registerShape(name, ShapeClass)`).

## Quick Start

```js
import { UI } from './UI.js';

console.log(UI.getShapes());
// ['circle', 'oval', 'pill', 'square', 'rectangle', 'triangle', ...]

UI.createButton('hexagon', {
  content: 'Hex',
  fill: { stops: ['#6366f1', '#ec4899'], angle: 135 },
  stroke: { type: 'double', colors: '#0f172a', widths: 2 },
  shadow: '0 8px 20px rgba(99,102,241,0.35)',
});
```

## Registered Shapes

| Shape | Segment Count | Aspect Policy | CSS Mode | Extra `shape` Options |
|---|---|---|---|---|
| `circle` | 4 | `1:1` | Yes | — |
| `oval` | 4 | `free` | No (SVG) | — |
| `pill` | 4 | `free` | Yes | — |
| `square` | 4 | `1:1` | Yes | `cornerRadius` (default `8`) |
| `rectangle` | 4 | `free` | Yes | `cornerRadius` (default `10`) |
| `triangle` | 3 | `free` | No (SVG) | `cornerRadius`, `startAngle` |
| `pentagon` | 5 | `free` | No (SVG) | `cornerRadius`, `startAngle` |
| `hexagon` | 6 | `free` | No (SVG) | `cornerRadius`, `startAngle` |
| `octagon` | 8 | `free` | No (SVG) | `cornerRadius`, `startAngle` |
| `star` | `points * 2` (default `10`) | `1:1` | No (SVG) | `points` (default `5`), `innerRatio` (default `0.45`), `cornerRadius`, `startAngle` |
| `pizza` | 3 | `free` | No (SVG) | `arcDepth` (default `0.18`), `cornerRadius` (default `10`) |
| `paper` | 4 | `free` | No (SVG) | `waveAmplitude` |
| `oil` | 4 | `free` | No (SVG) | — |
| `3dsquare` | 4 | `free` | No (SVG) | `skew` |
| `cloud` | 8 | `free` | No (SVG) | — |
| `halfbox` | 3 | `free` | No (SVG) | — |

### CSS vs SVG Mode
Shapes that return `supportsCssMode() === true` (`circle`, `oval` is SVG, `pill`, `square`, `rectangle`) render using native CSS borders/backgrounds **unless** any SVG-only feature is requested:
- Rotation (`shape.angle`)
- Gradient `fill.stops`, `fill.pattern`, `fill.shimmer`, `fill.spotlight`, `fill.bevel`, or `fill.glass`
- Non-`solid` `stroke.type`
- `stroke.marchingAnts`, `stroke.glow`, `stroke.dashArray`, or `stroke.colors: 'gradient'`
- Per-edge arrays with differing `stroke.colors` or `stroke.widths`

## Attributes

| Attribute | Type | Description |
|---|---|---|
| `shape` | `string \| object` | Shape name or `{ type, cornerRadius, angle, rotateText, morphOnHover, pad, ... }` |
| `fill` | `string \| object` | Color string or `{ type: 'linear'\|'radial', color, stops, angle, glass, pattern, shimmer, spotlight, bevel }` |
| `stroke` | `string \| object \| Stroke` | Stroke type string, `UI.createStroke(...)` instance, or `{ type, colors, widths, dashArray, dashOffset, marchingAnts, glow, stops, angle, ... }` |
| `shadow` | `string \| object` | CSS shadow string or `{ value }` |

## Reference Methods

- `UI.getShapes()` — returns array of all registered shape names.
- `UI.registerShape(name, ShapeClass)` — registers a custom class extending `Shape`. Returns `boolean`.
- On shaped component references (`ComponentReference`):
  - `setShape(shape)` — swaps shape or updates shape options live.
  - `setFill(fill)` — updates fill live.
  - `setStroke(stroke)` — updates stroke live.
  - `setShadow(shadow)` — updates shadow live.
  - `getShapeMode()` — returns `'css'` or `'svg'` (where exposed, e.g. `ShapedButton`, `ShapedCard`).

## Practical Examples

```js
import { UI, Shape } from './UI.js';

// Register a custom diamond shape
class DiamondShape extends Shape {
  static shapeName = 'diamond';
  getSegmentCount() { return 4; }
  buildGeometry(w, h) {
    const cx = w / 2, cy = h / 2;
    const pts = [[cx, 0], [w, cy], [cx, h], [0, cy]];
    const fillPath = `M ${pts.map(p => p.join(' ')).join(' L ')} Z`;
    const edges = pts.map((p, i) => {
      const n = pts[(i + 1) % 4];
      return `M ${p[0]} ${p[1]} L ${n[0]} ${n[1]}`;
    });
    return { fillPath, edges };
  }
}

UI.registerShape('diamond', DiamondShape);
UI.createCard('diamond', { content: 'Custom!', fill: '#fef3c7', stroke: { colors: '#d97706', widths: 2 } });
```
