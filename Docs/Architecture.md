# UI Framework Architecture

A modular, zero-dependency frontend component framework built around a **3-Layer Architecture** that cleanly separates core infrastructure, reusable visual primitives (`Shapes` and `Text`), and interactive components (`Button`, and future `Card`, `Badge`, `Table`, `Input`).

---

## 1. Project Structure

```text
Framework/
├── UI.js                         # Public ESM + window.UI facade
├── index.html                    # Interactive component & shape gallery
├── Assets/                       # Raw design specs & Figma exports
├── Docs/                         # Architecture, API, Design, BaseComponent, Rules
├── Codetest/                     # Automated Vitest + jsdom unit tests
└── Components/
    ├── Core/                     # Layer 1: Core Infrastructure
    │   ├── Gateway.js            # Component & shape routing, policy checks, auto-mount
    │   ├── BaseComponent.js      # Shared DOM, classes, Identifiers, Css, events, destroy()
    │   ├── ErrorHandler.js       # Standardized { success, element, message } errors
    │   ├── Identifiers.js        # id / name registry & attribute binding
    │   └── Css.js                # Tracked inline style application
    ├── Shapes/                   # Layer 2a: Common Shapes Engine & Registry
    │   ├── Shape.js              # Base surface engine (CSS/SVG hybrid, fill, stroke, shadow)
    │   ├── PolygonShape.js       # Parametric n-gon builder + Triangle, Square, Rectangle, Pentagon, Hexagon, Octagon, Star
    │   ├── CurvedShape.js        # Curved silhouettes: Circle, Oval, Pill, Pizza
    │   ├── ShapeRegistry.js      # Central registry + per-component allowlist policy
    │   └── shape.css             # Scoped @layer framework surface & motion styles
    ├── Text/                     # Layer 2b: Text Primitives
    │   ├── Text.js               # Base Text class
    │   ├── TextGateway.js        # Text registry & schema
    │   ├── text.css              # Text variant styles
    │   └── Default|Gradient|Outline|Glow|Shimmer|Typewriter/
    └── Button/                   # Layer 3: Interactive Components
        ├── Button.js             # Raw HTML <button> parent (behaviour, slots, states)
        ├── ShapedButton.js       # Mounts any allowed Shape onto Button
        ├── ButtonGateway.js      # Variant registry, shape allowlist, attribute schema
        ├── button.css            # Shared button layout, ripple, spinner, focus tokens
        └── Pizza/                # Backwards-compatible PizzaButton preset
```

*(Lightweight re-export shims remain at `Components/*.js` for backwards-compatible imports.)*

---

## 2. The 3-Layer Architecture

### Layer 1 — Core Layer (`Components/Core/` + `UI.js`)
- **`UI.js` (Public Facade):** Exposes `Gateway.getPublicApi()` (`createButton`, `registerButton`, `createText`, `registerText`, `registerShape`, `getShapes`, plus any future `Gateway.defineComponent(...)` entries).
- **`Gateway.js`:** Validates `variantType` and `attributes`, resolves component variants or shape-backed components against per-component `allowedShapes` policies, executes `validateAndRender()`, auto-appends to `document.body`, and returns the DOM element (or `ComponentReference` when `reference: false`).
- **`BaseComponent.js`:** Provides shared element creation, `fw-*` class composition, `Identifiers`, `Css`, managed event/timer cleanup, `createChild(...)`, and `destroy()`.
- **`ErrorHandler.js`:** Centralizes validation and `{ success, element, message }` error formatting across Core, Shapes, Text, and Interactive Components.

### Layer 2 — Shape & Text Primitives (`Components/Shapes/` & `Components/Text/`)
**Strict One-Way Dependency Rule:** `Components/Shapes/` and `Components/Text/` **never** import `Button`, `UI.js`, or interactive components. Components compose primitives, never the reverse.

#### Common Shapes Engine (`Shape.js`)
Every surface shape inherits from `Shape` and gains:
1. **CSS-vs-SVG Hybrid Engine:**
   - Shapes returning `supportsCssMode() === true` (`RectangleShape`, `SquareShape`, `CircleShape`, `PillShape`) render with **zero `<svg>` nodes** using lightweight CSS styles (`border-radius`, `background`, `border`, `box-shadow`) whenever fill is a single solid color, stroke is uniform with no dashes/ants/glow, and angle is `0`.
   - Automatically promotes to parametric inline `<svg>` when gradients, patterns, shimmer, spotlight, bevel, glass, rotation, or multi-segment strokes are applied—and demotes back cleanly on live setter updates.
2. **Flexible Stroke & Fill Normalization:**
   - Scalar inputs (`stroke: { colors: '#fff', widths: 2 }`) broadcast across `getSegmentCount()` edges.
   - Partial arrays pad missing segments with theme-aware contrast defaults (`#ffffff` in dark mode, `#111111` in light mode).
3. **Aspect Policy & Safe Content Zone:**
   - `getAspectPolicy()` returns `'1:1'` (`Circle`, `Square`, `Star`) or `'free'` (`Rectangle`, `Pill`, `Oval`, `Pizza`, `Triangle`, `Pentagon`, `Hexagon`, `Octagon`).
   - `getSafePadding(w, h)` returns `{ top, right, bottom, left }` so components inset inner slots (`text`, `icon`, `badge`) without colliding with tips or rounded edges.

#### Built-in Shape Hierarchy
- **`PolygonShape extends Shape`:** Parametric `n`-gon builder with clamped per-corner rounding (`[r0, r1, ...]`) and per-edge `<path>` segments (`TriangleShape`, `SquareShape`, `RectangleShape`, `PentagonShape`, `HexagonShape`, `OctagonShape`, `StarShape`).
- **`CurvedShape extends Shape`:** Shared arc/ellipse builder (`CircleShape`, `OvalShape`, `PillShape`, `PizzaShape`).

#### Shape Registry & Per-Component Allowlists (`ShapeRegistry.js`)
- Registers all 11 built-in shapes (`circle`, `oval`, `pill`, `square`, `rectangle`, `triangle`, `pentagon`, `hexagon`, `octagon`, `star`, `pizza`).
- `ShapeRegistry.resolve(shapeName, allowedShapes, source)` enforces component-level policies:
  - `Button` sets `allowedShapes: '*'` (all surface shapes).
  - Future components such as `Table`, `Input`, or `Card` can declare `allowedShapes: ['rectangle', 'square', 'pill']` in `Gateway.defineComponent(...)`, and `Gateway` rejects unsupported shapes cleanly via `ErrorHandler.fail(...)`.

### Layer 3 — Interactive Components (`Components/Button/` & Future Components)
- **`Button` (`Button.js`):** Raw semantic `<button>` owning interaction behaviour (`hoverPull`, `clickPress`, `tilt3d`, `ripple`, `reducedMotion`), `textContent`/`Text` child integration, `icon`/`badge`/`spinner` slots, `disabled`/`loading`/`toggle`/`pressed` states, and `destroy()`.
- **`ShapedButton extends Button` (`ShapedButton.js`):** Composes any `Shape` from `ShapeRegistry`, maps `getAspectPolicy()` and `getSafePadding(w, h)` to sizing and `_contentWrap`, runs `ResizeObserver`, and exposes live setters (`setFill`, `setStroke`, `setShadow`, `setShape`, `setDimensions`, `setText`, `setLoading`, `setPressed`, `destroy`).
- **`PizzaButton extends ShapedButton`:** Thin backwards-compatible preset pre-bound to `'pizza'` (`PizzaShape`).

---

## 3. Public API & Attribute Flow

```javascript
import { UI } from './UI.js';

// Shape-backed button (automatically resolved via ButtonGateway -> ShapeRegistry)
const hexBtn = UI.createButton('hexagon', {
  content: { variant: 'gradient', content: 'Deploy', fill: { stops: ['#fde047', '#38bdf8'] } },
  dimensions: { width: 180, height: 76 },
  fill: { color: '#1e293b', shimmer: { trigger: 'hover' } },
  stroke: { colors: ['#38bdf8', '#a855f7'], widths: 2 },
  shadow: '0 6px 18px rgba(56, 189, 248, 0.35)',
  reference: false,
});

// Live updates preserve the same DOM element and listeners
hexBtn.setShape({ type: 'circle', cornerRadius: 0 });
hexBtn.setFill('#2563eb'); // Demotes automatically to CSS mode if stroke is uniform!
```

### Resolution Pipeline
1. `UI.create<Component>(variantType, attributes)` delegates to `Gateway.create(...)`.
2. `Gateway` checks the component's explicit `registry` first (e.g., `BUTTON_REGISTRY` for custom component variants).
3. If not found and the component defines `shapePolicy` (`allowedShapes` + `shapeComponentClass`), `Gateway` resolves `variantType` via `ShapeRegistry.resolve(...)`.
4. `Gateway` validates `attributes` against the component schema, calls `validateAndRender()`, auto-appends to `document.body`, and returns the `HTMLElement` (or `ComponentReference` when `reference: false`).

---

## 4. How to Add a New Shape in 15 Lines

Adding a new shape requires **zero changes** to `Button`, `ShapedButton`, `Text`, `Gateway.js`, or `UI.js`.

1. **Create a minimal `Shape` subclass** (extending `PolygonShape`, `CurvedShape`, or `Shape`) implementing only geometry & policies—never duplicate `<defs>`, gradients, patterns, shimmer, shadow padding, stroke normalization, or `destroy()`:

```javascript
import { PolygonShape } from './PolygonShape.js';

class DiamondShape extends PolygonShape {
  static shapeName = 'diamond';
  static defaultSides = 4;
  static defaultStartAngle = -90;

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.25),
      right: Math.round(w * 0.25),
      bottom: Math.round(h * 0.25),
      left: Math.round(w * 0.25),
    };
  }
}
```

2. **Register it** either in `Components/Shapes/ShapeRegistry.js` or dynamically at runtime:

```javascript
UI.registerShape('diamond', DiamondShape);

// Immediately usable in any shape-enabled component allowed by its policy:
const btn = UI.createButton('diamond', {
  content: 'Gem',
  fill: '#8b5cf6',
  stroke: { colors: ['#ddd6fe', '#c4b5fd'], widths: 2 },
});
```

### Required `Shape` Subclass Contract
| Member | Purpose |
|---|---|
| `static shapeName` | Lowercase registry key (e.g., `'diamond'`) |
| `getSegmentCount()` | Number of border segments for stroke normalization |
| `getAspectPolicy()` | `'free'` (default) or `'1:1'` |
| `getSafePadding(w, h)` | `{ top, right, bottom, left }` safe inner content rectangle |
| `buildGeometry(w, h, shapeConfig)` | Returns `{ fillPath, edges: string[], clipPath?, bevelPath? }` |
| `supportsCssMode()` / `applyCssSurface(...)` | Optional pure-CSS fast path (defaults to `false`) |
