import { ErrorHandler } from '../Core/ErrorHandler.js';
import { Shape } from './Shape.js';
import {
  TriangleShape,
  SquareShape,
  RectangleShape,
  PentagonShape,
  HexagonShape,
  OctagonShape,
  StarShape,
} from './PolygonShape.js';
import {
  CircleShape,
  OvalShape,
  PillShape,
  PizzaShape,
} from './CurvedShape.js';

const SHAPE_REGISTRY = new Map([
  ['circle', CircleShape],
  ['oval', OvalShape],
  ['pill', PillShape],
  ['square', SquareShape],
  ['rectangle', RectangleShape],
  ['triangle', TriangleShape],
  ['pentagon', PentagonShape],
  ['hexagon', HexagonShape],
  ['octagon', OctagonShape],
  ['star', StarShape],
  ['pizza', PizzaShape],
]);

/**
 * Central Shape Registry managing built-in and custom Shape subclasses
 * and enforcing per-component shape allowlists.
 */
class ShapeRegistry {
  static _registry = SHAPE_REGISTRY;

  /**
   * Registers a Shape subclass under `name`.
   * @param {string} [name='']
   * @param {typeof Shape|null} [ShapeClass=null]
   * @param {string} [source='ShapeRegistry.register']
   * @returns {boolean}
   */
  static register(name = '', ShapeClass = null, source = 'UI.registerShape') {
    if (typeof name !== 'string' || !name.trim()) {
      const err = ErrorHandler.fail(source, 'Shape name must be a non-empty string.');
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error(err.message);
      }
      return false;
    }
    if (typeof ShapeClass !== 'function' || !(ShapeClass.prototype instanceof Shape)) {
      const err = ErrorHandler.fail(source, 'ShapeClass must extend Shape.');
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error(err.message);
      }
      return false;
    }
    const key = name.trim().toLowerCase();
    ShapeRegistry._registry.set(key, ShapeClass);
    return true;
  }

  /**
   * @param {string} name
   * @returns {typeof Shape|undefined}
   */
  static get(name) {
    if (typeof name !== 'string') return undefined;
    return ShapeRegistry._registry.get(name.trim().toLowerCase());
  }

  /**
   * @param {string} name
   * @returns {boolean}
   */
  static has(name) {
    if (typeof name !== 'string') return false;
    return ShapeRegistry._registry.has(name.trim().toLowerCase());
  }

  /**
   * Returns all registered shape names.
   * @returns {string[]}
   */
  static list() {
    return Array.from(ShapeRegistry._registry.keys());
  }

  /**
   * Checks whether `shapeName` is permitted by `allowedShapes`.
   * `'*'` or `null`/`undefined` permits any registered shape; arrays restrict to exact matches.
   * @param {string} shapeName
   * @param {string[]|'*'|null|undefined} allowedShapes
   * @returns {boolean}
   */
  static isAllowed(shapeName, allowedShapes) {
    if (!allowedShapes || allowedShapes === '*') return true;
    const key = String(shapeName || '').trim().toLowerCase();
    if (Array.isArray(allowedShapes)) {
      return allowedShapes.map((s) => String(s).trim().toLowerCase()).includes(key);
    }
    if (allowedShapes instanceof Set) {
      return allowedShapes.has(key);
    }
    return false;
  }

  /**
   * Validates existence and component allowlist for `shapeName`, returning `{ ShapeClass, error }`.
   * @param {string} shapeName
   * @param {string[]|'*'|null|undefined} allowedShapes
   * @param {string} [source='ShapeRegistry.resolve']
   * @returns {{ ShapeClass: typeof Shape|null, error: object|null }}
   */
  static resolve(shapeName, allowedShapes = '*', source = 'ShapeRegistry.resolve') {
    if (typeof shapeName !== 'string' || !shapeName.trim()) {
      return {
        ShapeClass: null,
        error: ErrorHandler.fail(source, 'shapeName must be a non-empty string.'),
      };
    }
    const key = shapeName.trim().toLowerCase();
    const ShapeClass = ShapeRegistry._registry.get(key);
    if (!ShapeClass) {
      const supported = ShapeRegistry.list().join(', ') || 'none';
      return {
        ShapeClass: null,
        error: ErrorHandler.fail(
          source,
          `Unknown shape "${shapeName.trim()}". Supported shapes: ${supported}.`
        ),
      };
    }
    if (!ShapeRegistry.isAllowed(key, allowedShapes)) {
      const allowedList = Array.isArray(allowedShapes)
        ? allowedShapes.join(', ')
        : Array.from(allowedShapes).join(', ');
      return {
        ShapeClass: null,
        error: ErrorHandler.fail(
          source,
          `Shape "${key}" is not allowed for this component. Allowed shapes: ${allowedList || 'none'}.`
        ),
      };
    }
    return { ShapeClass, error: null };
  }
}

export { ShapeRegistry, SHAPE_REGISTRY };
