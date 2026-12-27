# Strokes

Parametric SVG border styles managed by `StrokeRegistry` and usable in any shaped component's `stroke` option (`UI.createStroke(type, options)`, `UI.getStrokes()`, `UI.registerStroke(name, StrokeClass)`).

## Quick Start

```js
import { UI } from './UI.js';

const stroke = UI.createStroke('zigzag', { amplitude: 4, frequency: 10 });

UI.createCard('rectangle', {
  content: 'Zigzag Border',
  fill: '#ffffff',
  stroke: { ...stroke.toConfig(), colors: '#2563eb', widths: 2 },
});
```

## Registered Strokes

All non-`solid` strokes automatically switch their host shape to SVG rendering mode.

| Stroke | Description | Key Options |
|---|---|---|
| `solid` | Standard smooth path stroke (CSS-mode compatible) | `dashArray`, `dashOffset` |
| `double` | Parallel outer and inner strokes | `gap`, `dashArray`, `dashOffset` |
| `zigzag` | Crisp geometric zig-zag wave | `amplitude`, `frequency`, `inverse` |
| `circlezig` | Smooth rounded-curve zig-zag wave | `amplitude`, `frequency`, `radius`, `inverse` |
| `shape` | Stamps a shape repeatedly along the contour | `shape` (default `'circle'`), `size`, `gap` |
| `brush` | Continuous paint brush band with bristled edges | `amplitude`, `density`, `seed` |
| `spaghetti` | Tight parallel multi-strand organic lines | `strands` (default `3`), `amplitude`, `frequency` |
| `vapour` | Fine-mist stipple spray hugging the contour | `amplitude`, `density`, `seed` |
| `oil` | Thick impasto paint band with feathered edges | `amplitude`, `density`, `seed` |
| `gapfill` | Soft-edged stamped shapes with deliberate gaps | `shape` (default `'circle'`), `size`, `gap` |

## Attributes

Passed directly inside a component's `stroke` object or as options to `UI.createStroke(strokeType, options)`:

| Attribute | Type | Description |
|---|---|---|
| `type` | `string` | Registered stroke name (default `'solid'`) |
| `colors` | `string \| string[]` | Single color, `'gradient'`, or per-segment color array |
| `widths` | `number \| number[]` | Single width (default `2`) or per-segment width array |
| `dashArray` | `string \| string[]` | SVG dash pattern or per-segment array |
| `dashOffset` | `number \| number[]` | SVG dash offset or per-segment array |
| `marchingAnts` | `boolean` | Animates dashed strokes continuously |
| `glow` | `string` | Glow color applied to stroke |
| `stops` | `Array<string \| { offset, color }>` | Gradient stops when `colors: 'gradient'` |
| `angle` | `number` | Gradient angle in degrees |
| `inverse` | `boolean` | Flips wave direction (`zigzag`, `circlezig`) |
| `amplitude` | `number` | Wave/spread amplitude (min `0.5`) |
| `frequency` | `number` | Wave wavelength/period (min `2`) |
| `radius` | `number` | Corner rounding for `circlezig` |
| `shape` | `string` | Stamp shape name for `shape` / `gapfill` |
| `size` | `number` | Stamp size for `shape` / `gapfill` |
| `gap` | `number` | Spacing between lines (`double`) or stamps (`shape`, `gapfill`) |
| `strands` | `number` | Number of strands for `spaghetti` (default `3`) |
| `density` | `number` | Texture density multiplier (`brush`, `vapour`, `oil`) |
| `seed` | `number` | Deterministic PRNG seed for organic strokes |

## Reference Methods

- `UI.getStrokes()` — returns array of all registered stroke names.
- `UI.createStroke(strokeType, options)` — returns a `Stroke` instance (or `null` on error).
- `UI.registerStroke(name, StrokeClass)` — registers a single-word lowercase stroke name extending `Stroke`. Returns `boolean`.
- `Stroke` instance methods: `getType()`, `getOptions()`, `toConfig()`, `isSvgRequired()`, `renderEdge(groupEl, ctx)`.

## Practical Examples

```js
import { UI } from './UI.js';

// Multi-segment colors & widths on a 4-edge rectangle
UI.createCard('rectangle', {
  content: 'Multi-edge border',
  fill: '#f8fafc',
  stroke: {
    type: 'solid',
    colors: ['#ef4444', '#f59e0b', '#10b981', '#3b82f6'],
    widths: [4, 2, 4, 2],
  },
});

// Using a Stroke instance directly
const wavy = UI.createStroke('circlezig', { amplitude: 4, frequency: 14, radius: 0.6 });
UI.createButton('pill', { content: 'Wavy', fill: '#fff', stroke: wavy });
```
