/**
 * Centralized ErrorHandler for the UI Framework.
 * Standardizes validation, error formatting, and { success, element, message }
 * responses without leaking internal implementation details.
 */
class ErrorHandler {
  static CONTEXT_PREFIX = 'UIFramework';

  /**
   * Formats a standardized failure response object.
   * @param {string} source - Component or gateway name.
   * @param {string} reason - Safe, user-facing description of the failure.
   * @returns {{ success: false, element: null, message: string }}
   */
  static fail(source, reason) {
    const safeSource = typeof source === 'string' && source.trim() ? source.trim() : 'Component';
    const safeReason =
      typeof reason === 'string' && reason.trim()
        ? reason.trim()
        : 'An unexpected error occurred while creating the component.';
    return {
      success: false,
      element: null,
      message: `[${ErrorHandler.CONTEXT_PREFIX}:${safeSource}] ${safeReason}`,
    };
  }

  /**
   * Formats a standardized success response object.
   * @param {object} element - ComponentReference facade.
   * @param {string} [message='Component created successfully']
   * @returns {{ success: true, element: object, message: string }}
   */
  static ok(element, message = 'Component created successfully') {
    return {
      success: true,
      element,
      message,
    };
  }

  /**
   * Catches unexpected runtime errors and converts them into safe responses
   * without exposing internal stack traces or file paths.
   * @param {string} source
   * @param {unknown} err
   * @returns {{ success: false, element: null, message: string }}
   */
  static handleException(source, err) {
    if (err instanceof TypeError || err instanceof RangeError) {
      return ErrorHandler.fail(source, err.message);
    }
    return ErrorHandler.fail(source, 'Unable to initialize component with the provided configuration.');
  }

  /**
   * Validates that variantType is a non-empty string and registered.
   * @param {string} source
   * @param {unknown} variantType
   * @param {Map<string, Function>} registry
   * @returns {{ success: false, element: null, message: string } | null}
   */
  static validateVariant(source, variantType, registry) {
    if (typeof variantType !== 'string' || !variantType.trim()) {
      return ErrorHandler.fail(source, 'variantType must be a non-empty string.');
    }
    const key = variantType.trim().toLowerCase();
    if (!registry.has(key)) {
      const supported = Array.from(registry.keys()).join(', ') || 'none';
      return ErrorHandler.fail(
        source,
        `Unknown variant "${variantType.trim()}". Supported variants: ${supported}.`
      );
    }
    return null;
  }

  /**
   * Validates that attributes is either undefined/null or a plain object,
   * and checks top-level concern types against a schema.
   * @param {string} source
   * @param {unknown} attributes
   * @param {Record<string, string[]>} [schema]
   * @returns {{ success: false, element: null, message: string } | null}
   */
  static validateAttributes(source, attributes, schema = {}) {
    if (attributes === undefined || attributes === null) {
      return null;
    }
    if (typeof attributes !== 'object' || Array.isArray(attributes)) {
      return ErrorHandler.fail(source, 'attributes must be a plain object.');
    }

    for (const [key, allowedTypes] of Object.entries(schema)) {
      if (!(key in attributes) || attributes[key] === undefined) continue;
      const val = attributes[key];
      const actualType = Array.isArray(val) ? 'array' : val === null ? 'null' : typeof val;
      if (!allowedTypes.includes(actualType)) {
        return ErrorHandler.fail(
          source,
          `Invalid type for "${key}": expected ${allowedTypes.join(' or ')}, received ${actualType}.`
        );
      }
    }
    return null;
  }
}

export { ErrorHandler };
