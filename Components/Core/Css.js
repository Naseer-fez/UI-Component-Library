/**
 * Centralized Css helper for applying inline CSS declarations
 * (style object or inline CSS string) onto a component's root element.
 */
class Css {
  static _appliedProps = new WeakMap();

  /**
   * Normalizes a CSS input (object or string) with a safe default.
   * @param {object|string} [css={}]
   * @returns {object|string}
   */
  static normalize(css = {}) {
    if (typeof css === 'string') return css.trim();
    if (css && typeof css === 'object' && !Array.isArray(css)) {
      return { ...css };
    }
    return {};
  }

  /**
   * Clears previously applied inline properties for `element` without
   * disturbing unrelated framework inline styles.
   * @param {HTMLElement} element
   */
  static _clearPrevious(element) {
    const prevProps = Css._appliedProps.get(element);
    if (!prevProps) return;
    for (const prop of prevProps) {
      if (prop.startsWith('--') || prop.includes('-')) {
        element.style.removeProperty(prop);
      } else {
        element.style[prop] = '';
      }
    }
  }

  /**
   * Applies inline CSS properties or a CSS declaration string to an element
   * without overwriting unrelated framework inline styles.
   * Replaces any properties previously applied via Css.apply().
   * @param {HTMLElement|null} [element=null]
   * @param {object|string} [css={}]
   * @returns {object|string}
   */
  static apply(element = null, css = {}) {
    const normalized = Css.normalize(css);
    if (!element || !element.style) return normalized;

    Css._clearPrevious(element);
    const nextProps = new Set();

    if (typeof normalized === 'string') {
      if (normalized) {
        const declarations = normalized.split(';');
        for (const decl of declarations) {
          const colonIdx = decl.indexOf(':');
          if (colonIdx <= 0) continue;
          const prop = decl.slice(0, colonIdx).trim();
          const val = decl.slice(colonIdx + 1).trim();
          if (prop) {
            element.style.setProperty(prop, val);
            nextProps.add(prop);
          }
        }
      }
      Css._appliedProps.set(element, nextProps);
      return normalized;
    }

    for (const [prop, val] of Object.entries(normalized)) {
      if (val === undefined || val === null) continue;
      if (prop.startsWith('--') || prop.includes('-')) {
        element.style.setProperty(prop, String(val));
      } else {
        element.style[prop] = String(val);
      }
      nextProps.add(prop);
    }

    Css._appliedProps.set(element, nextProps);
    return normalized;
  }
}

export { Css };
