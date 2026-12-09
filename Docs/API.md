## File Info
This file is to create a Unified Public API interface across the entire framework.
___
###  Naming Rules

- This Framework uses camelCase for naming the functions.
- Any global values or variables will use ALL CAPS.
- Class names must follow PascalCase naming conventions.
___
### Class Rules

- Each component will have a parent class from which all the basic interface will be initialized, along with the default behavior of the component implemented to reduce boilerplate code.
- Each design variant component will have its own class, which will inherit from the parent component class.
- The parent class is the actual raw HTML component without any designs applied to it.
- The child classes are the designs that are being applied to these components.
___
### Public Function

Public functions are the exposed functions to the end user, by which the user can access the components and use them.<br> 
<b>Return:</b><br>
These components return three things:
- Information Flag: To notify the success or failure of the component.
- DOM Reference: Provides access to the generated DOM element so that developers can manipulate the component after initialization.
- Info Message: Used in the case of a failure.
``` javascript
{
    success: true,
    element: ComponentReference,
    message: "Component created successfully"
}
```
___
### Internal Error Handling

All functions must implement appropriate error handling and provide clear, meaningful error messages when an operation fails.

A centralized Error Handling class must be implemented to standardize error creation, processing, and reporting across the framework.

Individual components should delegate common error-handling operations to this centralized implementation to minimize duplicated code.

Errors should contain sufficient information to identify the source and nature of the failure.

Internal implementation details should not be unnecessarily exposed to end users.
___

