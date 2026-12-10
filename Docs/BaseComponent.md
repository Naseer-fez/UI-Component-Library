# BaseComponent Inheritance Guide

Reference for extending [BaseComponent.js](../Components/BaseComponent.js) when building new component parent classes (`Card`, `Table`, `Input`, etc.) to minimize boilerplate and avoid duplicating core logic.

---

## 1. What `BaseComponent` Already Handles
Do **not** re-implement these in subclasses:

| Feature | Provided Members |
|---|---|
| Element & ARIA | `this.element` (`document.createElement(tag)`), `ariaLabel` attribute, `this.attributes` |
| Class Composition | `_baseClass`, `_variantClass`, `_stateClasses` (`Set`), `_userClass`, `_applyClasses()` |
| Identifiers & CSS | `processIdentifiers()`, `processCss()`, `getIdentifiers()`, `setIdentifiers()`, `getCss()`, `setCss()` |
| Events & Timers | `_bindUserEvents(attributes.events)`, `_addManagedListener(target, event, fn, opts)`, `this._timers` (`Set`) |
| Child Composition | `createChild(componentType, variantType, attributes)` (delegates to `Gateway.createChild`) |
| Facade & Cleanup | `getElement()`, `getClass()`, `setClass()`, `getReference()`, `destroy()` |

---

## 2. Minimal Subclass Pattern

```javascript
import { BaseComponent } from '../BaseComponent.js';

class Card extends BaseComponent {
  constructor(attributes = {}, baseClass = 'fw-card') {
    super(attributes, baseClass, 'div'); // creates element, applies identifiers, css, classes, events
    this._variantClass = 'fw-card--default';
    this._applyClasses();
  }

  // Optional: return { success: false, element: null, message } on invalid nested attrs, else null
  validateAndRender() {
    this.render();
    return null;
  }

  render() {
    // Apply Card-specific state/styles in place
  }

  destroy() {
    // Clean up Card-specific timers/observers/child refs first, then:
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      // Expose only Card-specific methods here
    };
  }
}
```

---

## 3. Inheritance Rules to Keep Code Minimal
1. **Pass `(attributes, baseClass, tag)` to `super()`:** Validate `tag` before `super()` if restricted (like `Text` checking `ALLOWED_TAGS`).
2. **Use `_stateClasses` instead of overriding `_applyClasses()`:** Add/remove `fw-*` state classes in `this._stateClasses` and call `this._applyClasses()`.
3. **Register listeners & timers with Base:**
   - DOM listeners: `this._addManagedListener(target, event, handler)` (auto-removed on `destroy()`).
   - Timers: `this._timers.add(timerId)` (auto-cleared via `clearTimeout`/`clearInterval` on `destroy()`).
4. **Always call `super.render()` in variant subclasses:** Variant `render()` overrides must call `super.render()` so parent processors (e.g. `dimensions`) are never skipped.
5. **Compose nested components with `this.createChild(...)`:** Never import `Gateway` or sibling components directly; `this.createChild('text', variant, attrs)` creates child components without auto-appending them to `document.body`.
6. **Always spread `...super.getReference()` and call `super.destroy()`:** Never rewrite base getters/setters or `Identifiers.unregister()` in subclasses.
