import { BaseComponent } from './BaseComponent.js';
import { ErrorHandler } from './ErrorHandler.js';
import { Identifiers } from './Identifiers.js';
import { Css } from './Css.js';
import { Shape } from '../Shapes/Shape.js';
import { ShapeRegistry, SHAPE_REGISTRY } from '../Shapes/ShapeRegistry.js';
import {
  Button,
  ShapedButton,
  BUTTON_REGISTRY,
  BUTTON_ATTRIBUTE_SCHEMA,
  BUTTON_DEFINITION,
} from '../Button/ButtonGateway.js';
import {
  Text,
  TEXT_REGISTRY,
  TEXT_ATTRIBUTE_SCHEMA,
  TEXT_DEFINITION,
} from '../Text/TextGateway.js';

/**
 * Central Gateway between UI.js, ShapeRegistry, and all component modules.
 * Isolates component imports, attribute schemas, shape policies, and registries
 * from the public UI facade.
 */
const Gateway = {
  BUTTON_REGISTRY,
  TEXT_REGISTRY,
  SHAPE_REGISTRY,
  BUTTON_ATTRIBUTE_SCHEMA,
  TEXT_ATTRIBUTE_SCHEMA,
  _components: new Map(),

  /**
   * Logs a standardized ErrorHandler failure message to console.error.
   * @param {{ message?: string }|null} failure
   */
  _logError(failure) {
    if (
      failure &&
      failure.message &&
      typeof console !== 'undefined' &&
      typeof console.error === 'function'
    ) {
      console.error(failure.message);
    }
  },

  /**
   * Auto-appends a created component's DOM element to the target container (default: document.body).
   * @param {HTMLElement|null} element
   * @param {HTMLElement|null} [target]
   */
  _mountElement(element, target) {
    if (!element) return;
    const container =
      target !== undefined
        ? target
        : typeof document !== 'undefined'
          ? document.body
          : null;
    if (container && typeof container.appendChild === 'function') {
      container.appendChild(element);
    }
  },

  /**
   * Registers a variant class into a target registry map.
   * Logs an error and returns false on invalid input.
   * @param {Map<string, Function>} registry
   * @param {string} [variantType='']
   * @param {Function|null} [VariantClass=null]
   * @param {string} [source='Gateway.register']
   * @returns {boolean}
   */
  register(registry, variantType = '', VariantClass = null, source = 'Gateway.register') {
    if (typeof variantType !== 'string' || !variantType.trim()) {
      Gateway._logError(ErrorHandler.fail(source, 'variantType must be a non-empty string.'));
      return false;
    }
    if (typeof VariantClass !== 'function') {
      Gateway._logError(ErrorHandler.fail(source, 'VariantClass must be a constructor/class.'));
      return false;
    }
    const key = variantType.trim().toLowerCase();
    registry.set(key, VariantClass);
    return true;
  },

  /**
   * Registers a Shape subclass in ShapeRegistry.
   * @param {string} [name='']
   * @param {typeof Shape|null} [ShapeClass=null]
   * @returns {boolean}
   */
  registerShape(name = '', ShapeClass = null) {
    return ShapeRegistry.register(name, ShapeClass, 'UI.registerShape');
  },

  /**
   * Returns all registered shape names from ShapeRegistry.
   * @returns {string[]}
   */
  getShapes() {
    return ShapeRegistry.list();
  },

  /**
   * Instantiates, validates, renders, and auto-appends a registered component variant
   * or shape-backed component (if `options.shapePolicy` is provided).
   * Returns the DOM element (or ComponentReference when `reference: false`) on success,
   * or logs the error and returns null on failure.
   * @param {Map<string, Function>} registry
   * @param {string} [variantType='']
   * @param {object} [attributes={}]
   * @param {Record<string, string[]>} [schema={}]
   * @param {string} [source='Gateway.create']
   * @param {object} [options={}]
   * @returns {object|null}
   */
  create(
    registry,
    variantType = '',
    attributes = {},
    schema = {},
    source = 'Gateway.create',
    options = {}
  ) {
    if (typeof variantType !== 'string' || !variantType.trim()) {
      Gateway._logError(ErrorHandler.fail(source, 'variantType must be a non-empty string.'));
      return null;
    }

    const key = variantType.trim().toLowerCase();
    const shapePolicy = options?.shapePolicy;
    let instanceFactory = null;

    if (registry.has(key)) {
      const VariantClass = registry.get(key);
      instanceFactory = () => new VariantClass(attributes ?? {});
    } else if (shapePolicy && typeof shapePolicy.shapeComponentClass === 'function') {
      const { ShapeClass, error } = ShapeRegistry.resolve(
        key,
        shapePolicy.allowedShapes,
        source
      );
      if (error || !ShapeClass) {
        Gateway._logError(error);
        return null;
      }
      const ShapeComponent = shapePolicy.shapeComponentClass;
      instanceFactory = () =>
        new ShapeComponent(attributes ?? {}, key, {
          allowedShapes: shapePolicy.allowedShapes,
        });
    } else {
      Gateway._logError(ErrorHandler.validateVariant(source, variantType, registry));
      return null;
    }

    const attrError = ErrorHandler.validateAttributes(source, attributes, schema);
    if (attrError) {
      Gateway._logError(attrError);
      return null;
    }

    try {
      const instance = instanceFactory();
      if (typeof instance.validateAndRender === 'function') {
        const validationFailure = instance.validateAndRender();
        if (validationFailure) {
          instance.destroy?.();
          Gateway._logError(validationFailure);
          return null;
        }
      } else if (typeof instance.render === 'function') {
        instance.render();
      }

      if (options?.autoAppend !== false) {
        Gateway._mountElement(instance.getElement?.(), options?.target);
      }

      const returnDom = options?.forceReference ? false : attributes?.reference !== false;
      return returnDom ? instance.getElement() : instance.getReference();
    } catch (err) {
      Gateway._logError(ErrorHandler.handleException(source, err));
      return null;
    }
  },

  /**
   * Creates a child component (e.g. Text inside Button) without auto-appending to document.body.
   * Always returns the ComponentReference so the parent can manage its destroy() lifecycle.
   * @param {string} componentName
   * @param {string} [variantType='']
   * @param {object} [attributes={}]
   * @returns {object|null}
   */
  createChild(componentName, variantType = '', attributes = {}) {
    const entry = Gateway._components.get(String(componentName || '').trim().toLowerCase());
    if (!entry) return null;
    const resolvedVariant = variantType || entry.defaultVariant;
    return Gateway.create(
      entry.registry,
      resolvedVariant,
      attributes,
      entry.schema,
      `UI.${entry.createMethod}`,
      {
        autoAppend: false,
        forceReference: true,
        shapePolicy: entry.shapePolicy,
      }
    );
  },

  /**
   * Defines a plug-and-play component type with its own variant registry, attribute schema,
   * and optional shape allowlist policy, automatically generating `register<Name>` and `create<Name>`.
   * @param {string} name
   * @param {object} [config={}]
   */
  defineComponent(name, config = {}) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new TypeError('Gateway.defineComponent requires a non-empty component name.');
    }
    const cleanName = name.trim();
    const pascalName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
    const label = config.label || pascalName;
    const registry =
      config.registry instanceof Map
        ? config.registry
        : new Map(Array.isArray(config.variants) ? config.variants : []);
    const schema = config.schema && typeof config.schema === 'object' ? config.schema : {};
    const defaultVariant = typeof config.defaultVariant === 'string' ? config.defaultVariant : '';
    const shapePolicy =
      config.shapeComponentClass && config.allowedShapes !== undefined
        ? {
            allowedShapes: config.allowedShapes,
            shapeComponentClass: config.shapeComponentClass,
          }
        : null;

    const registerMethod = `register${pascalName}`;
    const createMethod = `create${pascalName}`;

    const register = (variantType = '', VariantClass = null) =>
      Gateway.register(registry, variantType, VariantClass, `UI.${registerMethod}`);

    const create = (variantType = defaultVariant, attributes = {}) =>
      Gateway.create(registry, variantType, attributes, schema, `UI.${createMethod}`, {
        shapePolicy,
      });

    const entry = {
      name: cleanName.toLowerCase(),
      label,
      registry,
      schema,
      defaultVariant,
      shapePolicy,
      registerMethod,
      createMethod,
      register,
      create,
    };

    Gateway._components.set(entry.name, entry);
    return entry;
  },

  /**
   * Returns a flat object of `register<Name>`, `create<Name>`, `registerShape`, and `getShapes`
   * suitable for building the public `UI` facade.
   * @returns {Record<string, Function>}
   */
  getPublicApi() {
    const api = {
      registerShape: (name = '', ShapeClass = null) => Gateway.registerShape(name, ShapeClass),
      getShapes: () => Gateway.getShapes(),
    };
    for (const entry of Gateway._components.values()) {
      api[entry.registerMethod] = entry.register;
      api[entry.createMethod] = entry.create;
    }
    return api;
  },
};

Gateway.defineComponent('Button', BUTTON_DEFINITION);
Gateway.defineComponent('Text', TEXT_DEFINITION);

BaseComponent._childFactory = (componentType, variantType = '', attributes = {}) =>
  Gateway.createChild(componentType, variantType, attributes);

BaseComponent._shapeFactory = (shapeName = '', options = {}) =>
  ShapeRegistry.resolve(
    shapeName,
    options?.allowedShapes ?? '*',
    options?.source || 'BaseComponent'
  );

export {
  Gateway,
  BaseComponent,
  ErrorHandler,
  Identifiers,
  Css,
  Shape,
  ShapeRegistry,
  SHAPE_REGISTRY,
  Button,
  ShapedButton,
  Text,
  BUTTON_REGISTRY,
  TEXT_REGISTRY,
  BUTTON_ATTRIBUTE_SCHEMA,
  TEXT_ATTRIBUTE_SCHEMA,
};
