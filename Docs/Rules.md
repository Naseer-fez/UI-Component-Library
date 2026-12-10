# AI Agent Coding Rules

Rules for building, extending, and maintaining components in this framework. Designed for modularity, consistency, and minimal rewrites. (See [Architecture.md](./Architecture.md), [API.md](./API.md), and [Design.md](./Design.md) for system structure, naming, and visual/CSS specs.)

---

## 1. Inherit `BaseComponent` — Never Duplicate Boilerplate
- Every new component parent class (`Card`, `Table`, `Input`, etc.) **must extend** `Components/Core/BaseComponent.js`.
- **Do not** re-implement DOM element creation, `fw-*` class composition (`_applyClasses`), `Identifiers`, `Css`, `_bindUserEvents`, `_addManagedListener`, `destroy()`, or base `getReference()` in component classes.
- In subclass `getReference()`, always spread `...super.getReference()` and add only component-specific methods.
- In subclass `destroy()`, clean up only subclass-specific timers, observers, or owned child refs, then call `super.destroy()`.

## 2. Two-Tier Gateway — Keep `UI.js` & `Components/Gateway.js` Clean
- **Never** import individual component variants in `UI.js` or `Components/Gateway.js`.
- Every component package (`Components/<Name>/`) must have its own package gateway (`<Name>Gateway.js`) that bundles:
  - Its variant imports and `<NAME>_REGISTRY`
  - Its `<NAME>_ATTRIBUTE_SCHEMA`
  - Its `<NAME>_DEFINITION` (`{ registry, schema, defaultVariant, label }`)
- **Adding a new variant** (e.g. `NeonButton`, `WaveText`): only create the variant class and register it in its package gateway (`ButtonGateway.js`, `TextGateway.js`). Do **not** edit `Components/Gateway.js` or `UI.js`.
- **Adding a new component type** (e.g. `Card`, `Table`): only add one import and one `Gateway.defineComponent('<Name>', <NAME>_DEFINITION)` call in `Components/Core/Gateway.js`. `UI.js` requires zero edits.
- **Adding a new shape:** extend `Shape` / `PolygonShape` / `CurvedShape` in `Components/Shapes/` and register it in `ShapeRegistry.js` (or dynamically via `UI.registerShape(name, ShapeClass)`). Shapes must **never** import `Button`, `Text`, or `UI.js`. Components declare `allowedShapes` in their `<NAME>_DEFINITION` to opt in or restrict shapes.

## 3. Let `Gateway` Handle Mounting, Errors & Returns
- Components **must not** append themselves to `document.body`. `Gateway.create(...)` automatically appends the element to `document.body` on success, logs via `console.error` on failure, and returns `null` on error.
- **Return Mode (`reference` boolean flag):**
  - Every component's `*_ATTRIBUTE_SCHEMA` **must** include `reference: ['boolean']`.
  - By default (`reference: true` or omitted), `Gateway.create(...)` returns the **real HTML DOM element** directly (so the caller can use native DOM methods like `.addEventListener()` without calling `.getElement()`).
  - When `reference: false` is passed in `attributes`, `Gateway.create(...)` returns the **`ComponentReference` facade** (exposing live setters, `getElement()`, and `destroy()`).
- When a component creates an **internal child component** (e.g. `Text`, `Badge`, or a nested `Shape` inside `Button`), always use `this.createChild(...)` (`BaseComponent` -> `Gateway.createChild(...)`, which sets `{ autoAppend: false, forceReference: true }`) so failed parent validation never leaves orphaned nodes in `document.body` and the parent owns the child's `destroy()` lifecycle.
- **Nested Elements & Nested Shapes Rule:** Never nest a native interactive `<button>` inside another `<button>` (invalid HTML). Nested visual shapes/elements inside interactive components must render on non-interactive `<span>` or `<div>` hosts (e.g., `Badge`, `Chip`, `ShapeBox`) positioned inside the parent's `getSafePadding(w, h)` content zone. If an interactive container ever needs nested interactive controls, use `<div role="button" tabindex="0">` with keyboard (`Enter`/`Space`) support instead of `<button>`.
- Validate nested/domain-specific attribute constraints inside `validateAndRender()` using `Components/Core/ErrorHandler.js` (`ErrorHandler.fail(source, reason)`). Never throw raw strings or leak stack traces.

## 4. Subclass Overrides & Edge-Case Safety
- When a variant subclass overrides `render()`, it **must call `super.render()`** instead of manually listing parent processor calls, ensuring shared concerns like `dimensions` are never skipped.
- Never duplicate logic across variants; extract shared helpers within the package if two variants share non-trivial code.
- Always route `id`/`name`/`className` updates through `processIdentifiers()` and user inline styles through `processCss()` so `Identifiers` registry cleanup and `Css` stale-property replacement stay intact.

## 5. Surgical Changes & Mandatory Verification
- Touch only the files required for the task; do not rewrite or restyle unrelated components.
- Every new component, variant, or core behavior change **must** have Vitest unit tests in `Codetest/` and pass `npm test` before completion.
