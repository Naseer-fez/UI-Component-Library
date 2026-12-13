/**
 * Centralized Identifiers helper for associating components with
 * DOM `id`, `className`, and `name` attributes.
 */
class Identifiers {
  static _registry = new Map();

  /**
   * Normalizes an identifiers input object with proper defaults.
   * @param {object} [identifiers={}]
   * @returns {{ id: string, className: string, name: string }}
   */
  static normalize(identifiers = {}) {
    if (!identifiers || typeof identifiers !== 'object' || Array.isArray(identifiers)) {
      return { id: '', className: '', name: '' };
    }
    const id = typeof identifiers.id === 'string' ? identifiers.id.trim() : '';
    const rawClass =
      typeof identifiers.className === 'string'
        ? identifiers.className
        : typeof identifiers.class === 'string'
          ? identifiers.class
          : '';
    const className = rawClass.trim();
    const name = typeof identifiers.name === 'string' ? identifiers.name.trim() : '';
    return { id, className, name };
  }

  /**
   * Applies `id` and `name` to the element, registers the association,
   * and returns the normalized `{ id, className, name }` object.
   * Clears `id` / `name` attributes when updated to empty/removed.
   * @param {HTMLElement|null} [element=null]
   * @param {object} [identifiers={}]
   * @param {object|null} [componentRef=null]
   * @returns {{ id: string, className: string, name: string }}
   */
  static apply(element = null, identifiers = {}, componentRef = null) {
    const normalized = Identifiers.normalize(identifiers);
    if (!element) return normalized;

    const targetRef = componentRef ?? element;

    if (normalized.id) {
      element.id = normalized.id;
      Identifiers._registry.set(`id:${normalized.id}`, { ref: targetRef, element });
    } else {
      element.removeAttribute('id');
    }

    if (normalized.name) {
      element.setAttribute('name', normalized.name);
      const nameKey = `name:${normalized.name}`;
      let nameMap = Identifiers._registry.get(nameKey);
      if (!(nameMap instanceof Map)) {
        nameMap = new Map();
        Identifiers._registry.set(nameKey, nameMap);
      }
      nameMap.set(element, targetRef);
    } else {
      element.removeAttribute('name');
    }

    return normalized;
  }

  /**
   * Looks up a registered component or element by `id` or `name`.
   * Returns a single reference when unique, or an array of references when
   * multiple components share the same `name`.
   * @param {string} [key='']
   * @returns {object|HTMLElement|Array<object|HTMLElement>|null}
   */
  static get(key = '') {
    if (typeof key !== 'string' || !key.trim()) return null;
    const trimmed = key.trim();
    const idEntry = Identifiers._registry.get(`id:${trimmed}`);
    if (idEntry) return idEntry.ref;

    const nameMap = Identifiers._registry.get(`name:${trimmed}`);
    if (nameMap instanceof Map && nameMap.size > 0) {
      if (nameMap.size === 1) {
        return nameMap.values().next().value;
      }
      return Array.from(nameMap.values());
    }

    return null;
  }

  /**
   * Removes any registry entries associated with the given identifiers.
   * When `element` is provided, only that element's entries are removed.
   * @param {object} [identifiers={}]
   * @param {HTMLElement|null} [element=null]
   */
  static unregister(identifiers = {}, element = null) {
    const normalized = Identifiers.normalize(identifiers);
    if (normalized.id) {
      const idKey = `id:${normalized.id}`;
      const entry = Identifiers._registry.get(idKey);
      if (entry && (!element || entry.element === element)) {
        Identifiers._registry.delete(idKey);
      }
    }
    if (normalized.name) {
      const nameKey = `name:${normalized.name}`;
      const nameMap = Identifiers._registry.get(nameKey);
      if (nameMap instanceof Map) {
        if (element) {
          nameMap.delete(element);
        } else {
          nameMap.clear();
        }
        if (nameMap.size === 0) {
          Identifiers._registry.delete(nameKey);
        }
      }
    }
  }
}

export { Identifiers };
