## File Info
Generic Figma-to-code conversion, browser design limits, and argument-handling spec for all components. Cross-ref: [Architecture.md](./Architecture.md) (gateway/class flow), [API.md](./API.md) (naming `camelCase` / `PascalCase` / `ALL_CAPS`, `{ success, element, message }` return, error handling).

## 1. Figma Authoring & Export
- **Bounding Frame:** Wrap every component/variant in a named Frame (`w × h`), using a **square Frame** for rotatable/animated assets so `scale()`, rotation, and shadows never clip. Frame maps 1:1 to DOM bounds.
- **Clean Exports:** Keep Frame fill/stroke empty (use Figma's page background for contrast, never placeholder backdrop rects) to avoid stray `<rect>` nodes. Use clean vector paths and Auto Layout on content slots to test short vs. long content.
- **Single-Page Variants:** Group states (`Default`, `Hover`, `Active`, `Disabled`, directional/theme variants) as named Frames/Variants on one page. Record segment indices, theme fallbacks, and timings in **Figma Comments** or canvas labels.
- **No Raw Exports at Runtime:** Never ship `.fig` files or raw Figma brush/expanded-stroke SVGs (which bloat file size). Use exports + screenshots/comments as specs to write compact **parametric JS `<path>` generators**.

## 2. Figma -> Code -> Argument Mapping
| Figma Source | HTML / CSS / SVG / JS Output | Argument Group |
|---|---|---|
| Frame (`w × h`) | Wrapper bounds, SVG `viewBox` + safe `pad` | `dimensions` |
| Content + Auto Layout | Inner slot (`textContent`, safe rectangular padding) | `content`, `typography` |
| Vector + Corner Radius | Parametric `<svg>` `<path>` (or CSS `clip-path`) | `shape` |
| Fill (solid / gradient) | Closed `<path fill>` + `<linearGradient>` / glass layer | `fill` |
| Stroke (edge specs) | Separate `<path>` segments (`[edge1, edge2, ...]`) | `stroke` |
| Effects (shadow / glow) | `filter: drop-shadow(...)` + `viewBox` `pad` | `shadow` |
| Layer Rotation | CSS `rotate(angle)` on visual layer (`rotateContent: false` default) | `shape.angle`, `shape.rotateContent` |
| Variants / Smart Animate | CSS transitions + JS pointer/state handlers | `behaviour`, `disabled`, `events` |

## 3. HTML / CSS / SVG Limits & Rules
- **Invisible Safe Content Zone:** DOM layout is always rectangular. Reserve an inner safe rectangle via padding so dynamic content never collides with angled edges, curves, or narrow tips.
- **Shape Strategy & 3 Tiers:**
  - *CSS `border-radius` / `clip-path: polygon()` (`%` or `calc()`):* Use for straight-edged cuts, chamfers, polygons, and organic pills.
  - *Parametric Inline `<svg>`:* Required for **curved + straight hybrid silhouettes**, **per-edge border colors/widths**, or arbitrary custom paths.
  - *3 Geometry Tiers:* Support (1) named presets, (2) regular `n`-gon (`sides`), or (3) explicit vector `path`/`points`. Avoid angle-only arrays without side lengths (cannot guarantee closed shapes).
- **Multi-Segment Borders:** CSS `border` stays rectangular and clips on `clip-path`. Render **1 closed fill `<path>`** + **separate `<path>` segments per edge**. Omitted colors fall back to global theme contrast (`[data-theme="dark"]`, `.dark` class, or `prefers-color-scheme: dark` -> light stroke, else dark stroke).
- **Responsive Sizing & Crisp Strokes:** Avoid `preserveAspectRatio="none"` distortion on curves/strokes. Default dimensions to `'auto'`, recompute geometry via `ResizeObserver`, and set `vector-effect="non-scaling-stroke"` when scaling.
- **Shadows & Focus:** `box-shadow`/`outline` clip on `clip-path`, ignore SVG shapes, and clip under `overflow: hidden`. Use `filter: drop-shadow(...)` with `viewBox` `pad` + `overflow: visible`, and draw `:focus-visible` via inner glow/stroke. Keep `shadow` optional (many `drop-shadow` layers add GPU blur passes).
- **Glass & Shimmer:** `backdrop-filter` fails on SVG `<path>`. For glassmorphism, use translucent SVG fill + highlight stroke, or a clipped `<span>`/`<div>` behind `<svg>` (`backdrop-filter` + `clip-path: path(...)` + matching `angle`). For shimmer/light-sweep, clip a gradient `<rect>` to the fill path and animate GPU `translateX()`.
- **Hitbox & Touch:** Match non-rectangular clicks via `clip-path` or wrapper `pointer-events: none` + SVG `<path>` `pointer-events: all`. Maintain `min-width: 44px; min-height: 44px` for touch targets.
- **CSS Scoping:** Prefix classes (`fw-*`), keep selectors flat or inside `@layer framework`, and avoid `!important` and Shadow DOM so user `className` overrides work. Expose `--fw-*` CSS tokens and use `rem`/`em`/`clamp()`.

## 4. Motion & JS Runtime Rules
- **GPU-Only Properties:** Animate only `transform` (`translate`, `scale`, `rotate`), `opacity`, `filter`, `fill`, `stroke`, or equal-vertex `clip-path`. Never animate `width`, `height`, `top`, `left`, `margin`, or `padding`—interactive states must not shift neighboring layout.
- **Morph Limit:** Only morph shapes with identical vertex counts; otherwise animate `transform`, color, or `filter`.
- **Safe Motion Margin & Ownership:** Outer wrappers need `overflow: visible` + padding covering max `scale` + `translate`. When JS drives `transform` (e.g., pointer-zone hover pull or timed click press-in), set `will-change: transform` and strip conflicting CSS `:hover`/`:active` `transform` rules.
- **Interruptions, Exit & A11y:** Cancel active Web Animations (`anim?.cancel()`) / clear timers on rapid input; lock conflicting hover updates during active press cycles; `await anim.finished` before `.remove()`. Respect `prefers-reduced-motion: reduce`.
- **States:** Implement `default`, `hover`, `active`, `focus-visible`, and `disabled` (`opacity`, `cursor: not-allowed`, guarded listeners).
- **JS Safety & Performance:** Assign user strings via `textContent` (never `innerHTML`); use safe semantic element defaults; generate DOM/SVG locally (never via remote API); mutate existing `<path>` attributes in place on updates instead of rebuilding DOM; expose `destroy()` to disconnect observers, global listeners, and timers.

## 5. Argument Passing & Handling (`Dictionary of Dictionaries`)
Gateway signature: `UI.create<Component>(variantType, attributes = {})` ([Architecture.md](./Architecture.md)):
- **1st Arg (`variantType`):** String selecting the child variant class extending the raw HTML parent class ([API.md](./API.md)).
- **2nd Arg (`attributes`):** Optional nested object with root primitives (`content`, `className`, `disabled`, `events`), centralized `identifiers` (`{ id, className, name }`) and `css` (inline style object/string), and concern sub-dictionaries (`dimensions`, `shape`, `fill`, `stroke`, `shadow`, `typography`, `layout`, `behaviour`).

### Handling, Normalization & Class Pipeline
- **Defaults & Partial Normalization:** Deep-merge each sub-dictionary over variant defaults. Pad partial arrays (e.g., fewer border entries than segments -> theme/default fallback). Coerce shorthands (`fill: "#fff"` -> `{ color: "#fff" }`, `shadow: "..."` -> CSS `drop-shadow`). Clamp numeric bounds (e.g., `cornerRadius`, non-negative `widths`) to prevent self-intersecting geometry.
- **Centralized Error Delegation:** Validate `variantType` and attribute types against schema; delegate failures to the centralized Error Handler returning `{ success: false, element: null, message }` ([API.md](./API.md)).
- **Parent / Child Processing ([Architecture.md](./Architecture.md) & [API.md](./API.md)):**
  1. **Parent Class (`<Component>`):** Creates raw unstyled HTML node, applies safe defaults (`textContent`, semantic attrs), delegates `identifiers` (`Identifiers`) and `css` (`Css`), merges `fw-*` prefix with `className`, and provides base getters/setters (`getElement()`, `getClass()`, `setClass()`, `getIdentifiers()`, `setIdentifiers()`, `getCss()`, `setCss()`, `setContent()`, `destroy()`). For text content in parent classes, `string` values update text directly, `object` values delegate to the `Text` class, and errors/null log via `ErrorHandler` and fall back to stringified text (or empty when `null`).
  2. **Child Variant Class (`<Variant><Component>`):** Normalizes `attributes` and dispatches each group to dedicated processor methods (`processDimensions()`, `processShape()`, `processFill()`, `processStroke()`, `processShadow()`, `processTypography()`, `processBehaviour()`, `render()`).
  3. **Live JavaBean Updates:** Concern setters (`setFill()`, `setStroke()`, `setShadow()`, `setShape()`, `setDimensions()`) merge only the updated sub-dictionary and re-run the affected processor + `render()` without recreating the DOM element or listeners.
  4. **Return Contract:** Returns `{ success, element, message }` ([API.md](./API.md)), where `element` is the `ComponentReference` exposing `getElement()` and live setters/getters.
