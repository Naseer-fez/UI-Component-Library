## File Info
This file is to create a Unified Public API interface across the entire framework.
___
###  Naming Rules

- This Framework uses camelCase for naming the functions.
- Any global values or variables will use ALL CAPS.
- Class names must follow PascalCase naming conventions.
___
### Class Rules

- All component parent classes (`Button`, `Text`, etc.) extend `Components/Core/BaseComponent.js`, which provides shared DOM element creation, `fw-*` class composition, centralized `Identifiers` and `Css` attribute handling, managed event/timer cleanup (`destroy()`), and the base `ComponentReference` facade.
- `UI.js` delegates component registration, shape registration (`registerShape`, `getShapes`), attribute schemas, `allowedShapes` policies, and creation through `Components/Core/Gateway.js` (`Gateway.defineComponent(...)`) so the public API stays decoupled from individual component imports.
- Each design variant component will have its own class, which will inherit from its component parent class.
- The parent class is the actual raw HTML component without any designs applied to it.
- The child classes are the designs that are being applied to these components.
___
### Public Function

Public functions are the exposed functions to the end user, by which the user can access the components and use them.<br> 
<b>Return & Auto-Mount:</b><br>
- On success, `Gateway` automatically appends the created component's DOM element to `document.body` and returns the `ComponentReference` facade directly (so `const b1 = UI.createButton('pizza', { content: 'Click Me' })` gives you the live reference with no intermediate checks or manual `appendChild`).
- On failure, `Gateway` logs the formatted `ErrorHandler` message via `console.error(...)` and returns `null`.
___
### Internal Error Handling

All functions must implement appropriate error handling and provide clear, meaningful error messages when an operation fails.

A centralized `ErrorHandler` class (`Components/Core/ErrorHandler.js`) standardizes error creation, processing, and reporting across the framework.

Individual components should delegate common error-handling operations to this centralized implementation to minimize duplicated code.

Errors should contain sufficient information to identify the source and nature of the failure.

Internal implementation details should not be unnecessarily exposed to end users.
___

