import { ErrorHandler } from '../Core/ErrorHandler.js';
import { Stroke } from './Stroke.js';
import {
  ZigzagStroke,
  CirclezigStroke,
  ShapeStroke,
  BrushStroke,
  SpaghettiStroke,
  VapourStroke,
  OilStroke,
  GapfillStroke,
  DoubleStroke,
} from './StrokeVariants.js';

const SINGLE_WORD_REGEX = /^[a-z0-9]+$/;

const STROKE_REGISTRY = new Map([
  ['solid', Stroke],
  ['double', DoubleStroke],
  ['zigzag', ZigzagStroke],
  ['circlezig', CirclezigStroke],
  ['shape', ShapeStroke],
  ['brush', BrushStroke],
  ['spaghetti', SpaghettiStroke],
  ['vapour', VapourStroke],
  ['oil', OilStroke],
  ['gapfill', GapfillStroke],
]);

/**
 * Central Stroke Registry managing built-in and custom Stroke subclasses.
 */
class StrokeRegistry {
  static _registry = STROKE_REGISTRY;

  /**
   * Registers a Stroke subclass under a single-word lowercase name.
   * @param {string} [name='']
   * @param {typeof Stroke|null} [StrokeClass=null]
   * @param {string} [source='UI.registerStroke']
   * @returns {boolean}
   */
  static register(name = '', StrokeClass = null, source = 'UI.registerStroke') {
    if (typeof name !== 'string' || !name.trim()) {
      const err = ErrorHandler.fail(source, 'Stroke name must be a non-empty string.');
      console.error?.(err.message);
      return false;
    }
    const trimmed = name.trim();
    if (!SINGLE_WORD_REGEX.test(trimmed)) {
      const err = ErrorHandler.fail(
        source,
        `Stroke name "${trimmed}" must be a single lowercase word (no spaces, hyphens, underscores, or camelCase).`
      );
      console.error?.(err.message);
      return false;
    }
    const key = trimmed.toLowerCase();
    if (
      typeof StrokeClass !== 'function' ||
      (StrokeClass !== Stroke && !(StrokeClass.prototype instanceof Stroke))
    ) {
      const err = ErrorHandler.fail(source, 'StrokeClass must extend Stroke.');
      console.error?.(err.message);
      return false;
    }
    StrokeRegistry._registry.set(key, StrokeClass);
    return true;
  }

  /**
   * @param {string} name
   * @returns {typeof Stroke|undefined}
   */
  static get(name) {
    if (typeof name !== 'string') return undefined;
    return StrokeRegistry._registry.get(name.trim().toLowerCase());
  }

  /**
   * @param {string} name
   * @returns {boolean}
   */
  static has(name) {
    if (typeof name !== 'string') return false;
    return StrokeRegistry._registry.has(name.trim().toLowerCase());
  }

  /**
   * @returns {string[]}
   */
  static list() {
    return Array.from(StrokeRegistry._registry.keys());
  }

  /**
   * Resolves a stroke type string to its Stroke subclass.
   * @param {string} [strokeType='solid']
   * @param {string} [source='StrokeRegistry.resolve']
   * @returns {{ StrokeClass: typeof Stroke|null, error: object|null }}
   */
  static resolve(strokeType = 'solid', source = 'StrokeRegistry.resolve') {
    if (typeof strokeType !== 'string' || !strokeType.trim()) {
      return {
        StrokeClass: null,
        error: ErrorHandler.fail(source, 'strokeType must be a non-empty string.'),
      };
    }
    const key = strokeType.trim().toLowerCase();
    const StrokeClass = StrokeRegistry._registry.get(key);
    if (!StrokeClass) {
      const supported = StrokeRegistry.list().join(', ');
      return {
        StrokeClass: null,
        error: ErrorHandler.fail(
          source,
          `Unknown stroke "${strokeType.trim()}". Supported strokes: ${supported}.`
        ),
      };
    }
    return { StrokeClass, error: null };
  }

  /**
   * Creates a Stroke instance from `strokeType` and `options`.
   * Logs via console.error and returns null on invalid input.
   * @param {string} [strokeType='solid']
   * @param {object} [options={}]
   * @param {string} [source='UI.createStroke']
   * @returns {Stroke|null}
   */
  static create(strokeType = 'solid', options = {}, source = 'UI.createStroke') {
    const { StrokeClass, error } = StrokeRegistry.resolve(strokeType, source);
    if (error || !StrokeClass) {
      if (error?.message) console.error?.(error.message);
      return null;
    }
    if (options !== undefined && options !== null && typeof options !== 'object') {
      const err = ErrorHandler.fail(source, 'Stroke options must be an object.');
      console.error?.(err.message);
      return null;
    }
    return new StrokeClass(options || {});
  }
}

export { StrokeRegistry, STROKE_REGISTRY };
