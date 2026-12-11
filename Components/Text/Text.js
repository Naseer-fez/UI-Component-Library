import { BaseComponent } from '../BaseComponent.js';
import { ErrorHandler } from '../ErrorHandler.js';

const ALLOWED_TAGS = new Set([
  'span',
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'label',
]);

const HOVER_CLASS_MAP = {
  lift: 'fw-text--hover-lift',
  scale: 'fw-text--hover-scale',
  brighten: 'fw-text--hover-brighten',
};

const ENTRANCE_CLASS_MAP = {
  fade: 'fw-text--enter-fade',
  'slide-up': 'fw-text--enter-slide-up',
  pop: 'fw-text--enter-pop',
};

/**
 * Checks if reduced motion is requested either explicitly or via media query.
 * @param {string|boolean} [setting='auto']
 * @returns {boolean}
 */
function prefersReducedMotion(setting = 'auto') {
  if (setting === true || setting === 'always') return true;
  if (setting === false || setting === 'never') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

/**
 * Normalizes numeric values to CSS px strings, passing through CSS strings as-is.
 * @param {number|string|undefined} val
 * @param {number} [min]
 * @returns {string|undefined}
 */
function normalizeCssLength(val, min = -Infinity) {
  if (val === undefined || val === null) return undefined;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return undefined;
    return `${Math.max(min, val)}px`;
  }
  if (typeof val === 'string' && val.trim()) {
    return val.trim();
  }
  return undefined;
}

/**
 * Builds a layered text-shadow outline fallback string for crisp stroke rendering.
 * @param {number} widthPx
 * @param {string} color
 * @returns {string}
 */
function buildOutlineShadow(widthPx, color) {
  const w = Math.max(0, Math.min(widthPx, 12));
  if (w === 0) return '';
  const offsets = [
    [-w, -w],
    [0, -w],
    [w, -w],
    [-w, 0],
    [w, 0],
    [-w, w],
    [0, w],
    [w, w],
  ];
  return offsets.map(([ox, oy]) => `${ox}px ${oy}px 0 ${color}`).join(', ');
}

/**
 * Parent Text class representing a semantic HTML text element (<span> by default)
 * with XSS-safe textContent assignment, fw-* class scoping, concern processors,
 * live setters, and cleanup lifecycle.
 */
class Text extends BaseComponent {
  /**
   * @param {object} [attributes={}]
   * @param {string} [baseClass='fw-text']
   */
  constructor(attributes = {}, baseClass = 'fw-text') {
    const attrs = attributes && typeof attributes === 'object' ? attributes : {};
    const rawTag = typeof attrs.tag === 'string' ? attrs.tag.trim().toLowerCase() : 'span';
    if (!ALLOWED_TAGS.has(rawTag)) {
      throw new TypeError(
        `Invalid tag "${rawTag}". Allowed tags: ${Array.from(ALLOWED_TAGS).join(', ')}.`
      );
    }

    super(attrs, baseClass, rawTag);
    this._tag = rawTag;
    this._dimensions = {};

    if (this._tag === 'label' && typeof this.attributes.htmlFor === 'string' && this.attributes.htmlFor.trim()) {
      this.element.htmlFor = this.attributes.htmlFor.trim();
    }

    // Internal concern state
    this._typography = {};
    this._fill = {};
    this._stroke = {};
    this._shadow = null;
    this._layout = {};
    this._behaviour = {
      hoverEffect: null,
      entranceAnimation: null,
      reducedMotion: 'auto',
    };

    const initialText = this._resolveInitialContent(this.attributes);
    this._rawText = initialText;
    this.element.textContent = initialText;
  }

  /**
   * Resolves initial text string safely from `content` or `text`.
   * @param {object} attrs
   * @returns {string}
   */
  _resolveInitialContent(attrs) {
    if (typeof attrs.content === 'string') return attrs.content;
    if (typeof attrs.text === 'string') return attrs.text;
    if (attrs.content !== undefined && attrs.content !== null) return String(attrs.content);
    if (attrs.text !== undefined && attrs.text !== null) return String(attrs.text);
    return '';
  }

  /**
   * Processes size and width dimensions: `{ width, minWidth, maxWidth, height, minHeight, maxHeight }`.
   * @param {object} [override={}]
   */
  processDimensions(override = {}) {
    if (!override || typeof override !== 'object') return;
    this._dimensions = { ...this._dimensions, ...override };
    const d = this._dimensions;
    const s = this.element.style;

    if (d.width !== undefined) s.width = normalizeCssLength(d.width, 0) ?? '';
    if (d.minWidth !== undefined) s.minWidth = normalizeCssLength(d.minWidth, 0) ?? '';
    if (d.maxWidth !== undefined) s.maxWidth = normalizeCssLength(d.maxWidth, 0) ?? '';
    if (d.height !== undefined) s.height = normalizeCssLength(d.height, 0) ?? '';
    if (d.minHeight !== undefined) s.minHeight = normalizeCssLength(d.minHeight, 0) ?? '';
    if (d.maxHeight !== undefined) s.maxHeight = normalizeCssLength(d.maxHeight, 0) ?? '';
  }

  /**
   * Processes typography styles.
   * @param {object} [override]
   */
  processTypography(override) {
    if (!override || typeof override !== 'object') return;
    this._typography = { ...this._typography, ...override };
    const t = this._typography;
    const s = this.element.style;

    if (t.fontFamily !== undefined) s.fontFamily = String(t.fontFamily);
    if (t.fontSize !== undefined) s.fontSize = normalizeCssLength(t.fontSize, 0) ?? '';
    if (t.fontWeight !== undefined) s.fontWeight = String(t.fontWeight);
    if (t.lineHeight !== undefined) s.lineHeight = String(t.lineHeight);
    if (t.letterSpacing !== undefined) s.letterSpacing = normalizeCssLength(t.letterSpacing) ?? '';
    if (t.textAlign !== undefined) s.textAlign = String(t.textAlign);
    if (t.textTransform !== undefined) s.textTransform = String(t.textTransform);
    if (t.fontStyle !== undefined) s.fontStyle = String(t.fontStyle);
  }

  /**
   * Processes fill styles: solid `{ color }` / string or gradient `{ stops, angle }`.
   * @param {string|object} [override]
   */
  processFill(override) {
    if (override === undefined) return;
    const normalized =
      typeof override === 'string'
        ? { color: override }
        : override && typeof override === 'object'
          ? override
          : null;
    if (!normalized) return;

    this._fill = { ...this._fill, ...normalized };
    const f = this._fill;
    const s = this.element.style;

    if (Array.isArray(f.stops) && f.stops.length > 0) {
      const angle = Number.isFinite(f.angle) ? `${f.angle}deg` : typeof f.angle === 'string' ? f.angle : '90deg';
      const stopStrings = f.stops.map((stop) => {
        if (typeof stop === 'string') return stop;
        if (stop && typeof stop === 'object') {
          return stop.offset !== undefined ? `${stop.color} ${stop.offset}` : String(stop.color);
        }
        return '';
      }).filter(Boolean);

      if (stopStrings.length > 0) {
        this._stateClasses.add('fw-text--gradient');
        s.backgroundImage = `linear-gradient(${angle}, ${stopStrings.join(', ')})`;
        s.webkitBackgroundClip = 'text';
        s.backgroundClip = 'text';
        s.color = 'transparent';
        s.webkitTextFillColor = 'transparent';
      }
    } else if (f.color !== undefined) {
      this._stateClasses.delete('fw-text--gradient');
      s.backgroundImage = '';
      s.webkitBackgroundClip = '';
      s.backgroundClip = '';
      s.webkitTextFillColor = '';
      s.color = String(f.color);
    }
    this._applyClasses();
  }

  /**
   * Processes stroke styles: `{ width, color, mode }` using `-webkit-text-stroke`
   * and/or layered `text-shadow` fallback.
   * @param {object} [override]
   */
  processStroke(override) {
    if (!override || typeof override !== 'object') return;
    this._stroke = { ...this._stroke, ...override };
    const st = this._stroke;
    const s = this.element.style;

    const rawWidth = typeof st.width === 'number' ? Math.max(0, st.width) : parseFloat(st.width);
    const widthNum = Number.isFinite(rawWidth) ? Math.max(0, rawWidth) : 1;
    const widthCss = typeof st.width === 'string' && st.width.trim() ? st.width.trim() : `${widthNum}px`;
    const color = typeof st.color === 'string' && st.color.trim() ? st.color.trim() : 'currentColor';
    const mode = st.mode === 'shadow' || st.mode === 'both' ? st.mode : 'stroke';

    if (mode === 'stroke' || mode === 'both') {
      s.webkitTextStroke = `${widthCss} ${color}`;
    } else {
      s.webkitTextStroke = '';
    }

    if (mode === 'shadow' || mode === 'both') {
      this._strokeShadow = buildOutlineShadow(widthNum, color);
    } else {
      this._strokeShadow = '';
    }
    this._syncTextShadow();
  }

  /**
   * Processes shadow styles: `{ x, y, blur, color }`, array of shadow objects, or CSS string.
   * @param {string|object|Array} [override]
   */
  processShadow(override) {
    if (override === undefined) return;
    this._shadow = override;
    this._syncTextShadow();
  }

  /**
   * Combines stroke fallback shadow (if any) and user shadow into `style.textShadow`.
   */
  _syncTextShadow() {
    const parts = [];
    if (this._strokeShadow) parts.push(this._strokeShadow);

    const sh = this._shadow;
    if (typeof sh === 'string' && sh.trim()) {
      parts.push(sh.trim());
    } else if (Array.isArray(sh)) {
      for (const layer of sh) {
        const formatted = this._formatShadowLayer(layer);
        if (formatted) parts.push(formatted);
      }
    } else if (sh && typeof sh === 'object') {
      const formatted = this._formatShadowLayer(sh);
      if (formatted) parts.push(formatted);
    }

    this.element.style.textShadow = parts.join(', ');
  }

  /**
   * Formats a single `{ x, y, blur, color }` shadow layer.
   * @param {object|string} layer
   * @returns {string}
   */
  _formatShadowLayer(layer) {
    if (typeof layer === 'string') return layer.trim();
    if (!layer || typeof layer !== 'object') return '';
    const x = normalizeCssLength(layer.x ?? 0) ?? '0px';
    const y = normalizeCssLength(layer.y ?? 0) ?? '0px';
    const blur = normalizeCssLength(layer.blur ?? 8, 0) ?? '8px';
    const color = typeof layer.color === 'string' && layer.color.trim() ? layer.color.trim() : 'rgba(0,0,0,0.4)';
    return `${x} ${y} ${blur} ${color}`;
  }

  /**
   * Processes layout styles: `{ wrap, maxLines, ellipsis, whiteSpace, userSelect, width, minWidth, maxWidth, height, minHeight, maxHeight }`.
   * @param {object} [override={}]
   */
  processLayout(override = {}) {
    if (!override || typeof override !== 'object') return;
    this._layout = { ...this._layout, ...override };
    const l = this._layout;
    const s = this.element.style;

    this._stateClasses.delete('fw-text--truncate');
    this._stateClasses.delete('fw-text--clamp');
    s.webkitLineClamp = '';

    if (l.userSelect !== undefined) {
      s.userSelect = String(l.userSelect);
    }

    if (
      l.width !== undefined ||
      l.minWidth !== undefined ||
      l.maxWidth !== undefined ||
      l.height !== undefined ||
      l.minHeight !== undefined ||
      l.maxHeight !== undefined
    ) {
      this.processDimensions({
        width: l.width,
        minWidth: l.minWidth,
        maxWidth: l.maxWidth,
        height: l.height,
        minHeight: l.minHeight,
        maxHeight: l.maxHeight,
      });
    }

    const maxLines = Number.isFinite(l.maxLines) ? Math.max(1, Math.floor(l.maxLines)) : null;

    if (maxLines && maxLines > 1) {
      this._stateClasses.add('fw-text--clamp');
      s.webkitLineClamp = String(maxLines);
      s.whiteSpace = l.whiteSpace ? String(l.whiteSpace) : 'normal';
    } else if (maxLines === 1 || l.ellipsis === true || l.wrap === false) {
      this._stateClasses.add('fw-text--truncate');
      s.whiteSpace = l.whiteSpace ? String(l.whiteSpace) : 'nowrap';
    } else if (l.whiteSpace !== undefined) {
      s.whiteSpace = String(l.whiteSpace);
    } else if (l.wrap === true) {
      s.whiteSpace = 'normal';
    }

    this._applyClasses();
  }

  /**
   * Processes GPU-only behaviour styles: `{ hoverEffect, entranceAnimation, reducedMotion }`.
   * @param {object} [override]
   */
  processBehaviour(override) {
    if (!override || typeof override !== 'object') return;
    this._behaviour = { ...this._behaviour, ...override };
    const b = this._behaviour;

    for (const cls of Object.values(HOVER_CLASS_MAP)) {
      this._stateClasses.delete(cls);
    }
    for (const cls of Object.values(ENTRANCE_CLASS_MAP)) {
      this._stateClasses.delete(cls);
    }

    const reduced = prefersReducedMotion(b.reducedMotion);
    if (!reduced) {
      if (b.hoverEffect && HOVER_CLASS_MAP[b.hoverEffect]) {
        this._stateClasses.add(HOVER_CLASS_MAP[b.hoverEffect]);
      }
      if (b.entranceAnimation && ENTRANCE_CLASS_MAP[b.entranceAnimation]) {
        this._stateClasses.add(ENTRANCE_CLASS_MAP[b.entranceAnimation]);
      }
    }

    this._applyClasses();
  }

  /**
   * Validates nested attribute values and runs initial render.
   * @returns {{ success: false, element: null, message: string } | null}
   */
  validateAndRender() {
    const a = this.attributes;

    if (a.dimensions) {
      for (const axis of ['width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight']) {
        const val = a.dimensions[axis];
        if (val !== undefined && val !== null) {
          if (typeof val === 'number' && (!Number.isFinite(val) || val < 0)) {
            return ErrorHandler.fail(
              'Text',
              `dimensions.${axis} must be a non-negative finite number.`
            );
          }
          if (typeof val !== 'number' && typeof val !== 'string') {
            return ErrorHandler.fail(
              'Text',
              `dimensions.${axis} must be a number or CSS size string.`
            );
          }
        }
      }
    }

    if (a.layout && a.layout.maxLines !== undefined) {
      if (
        typeof a.layout.maxLines !== 'number' ||
        !Number.isFinite(a.layout.maxLines) ||
        a.layout.maxLines <= 0
      ) {
        return ErrorHandler.fail('Text', 'layout.maxLines must be a positive number.');
      }
    }

    if (a.fill && typeof a.fill === 'object' && a.fill.stops !== undefined) {
      if (!Array.isArray(a.fill.stops)) {
        return ErrorHandler.fail('Text', 'fill.stops must be an array.');
      }
      for (const stop of a.fill.stops) {
        const validString = typeof stop === 'string' && stop.trim().length > 0;
        const validObj =
          stop &&
          typeof stop === 'object' &&
          !Array.isArray(stop) &&
          typeof stop.color === 'string' &&
          stop.color.trim().length > 0;
        if (!validString && !validObj) {
          return ErrorHandler.fail(
            'Text',
            'fill.stops entries must be color strings or objects with a color string.'
          );
        }
      }
    }

    this.render();
    return null;
  }

  /**
   * Runs all concern processors for initial or full render.
   */
  render() {
    this.processTypography(this.attributes.typography);
    this.processDimensions(this.attributes.dimensions);
    this.processFill(this.attributes.fill);
    this.processStroke(this.attributes.stroke);
    this.processShadow(this.attributes.shadow);
    this.processLayout(this.attributes.layout);
    this.processBehaviour(this.attributes.behaviour);
  }

  /** @param {object} [dimensionsUpdate={}] */
  setDimensions(dimensionsUpdate = {}) {
    this.processDimensions(dimensionsUpdate);
  }

  /** @param {string} [text=''] */
  setText(text = '') {
    const safeText = text === undefined || text === null ? '' : String(text);
    this._rawText = safeText;
    this.element.textContent = safeText;
  }

  /** @param {string} [content=''] */
  setContent(content = '') {
    this.setText(content);
  }

  /** @param {object} [typographyUpdate={}] */
  setTypography(typographyUpdate = {}) {
    this.processTypography(typographyUpdate);
  }

  /** @param {string|object} [fillUpdate={}] */
  setFill(fillUpdate = {}) {
    this.processFill(fillUpdate);
  }

  /** @param {object} [strokeUpdate={}] */
  setStroke(strokeUpdate = {}) {
    this.processStroke(strokeUpdate);
  }

  /** @param {string|object|Array} [shadowUpdate=''] */
  setShadow(shadowUpdate = '') {
    this.processShadow(shadowUpdate);
  }

  /** @param {object} [layoutUpdate={}] */
  setLayout(layoutUpdate = {}) {
    this.processLayout(layoutUpdate);
  }

  /** @param {object} [behaviourUpdate={}] */
  setBehaviour(behaviourUpdate = {}) {
    this.processBehaviour(behaviourUpdate);
  }

  /**
   * Returns a plain ComponentReference facade encapsulating internal state.
   * @returns {object}
   */
  getReference() {
    return {
      ...super.getReference(),
      setDimensions: (dimensions = {}) => this.setDimensions(dimensions),
      setText: (text = '') => this.setText(text),
      setContent: (content = '') => this.setContent(content),
      setTypography: (typography = {}) => this.setTypography(typography),
      setFill: (fill = {}) => this.setFill(fill),
      setStroke: (stroke = {}) => this.setStroke(stroke),
      setShadow: (shadow = '') => this.setShadow(shadow),
      setLayout: (layout = {}) => this.setLayout(layout),
      setBehaviour: (behaviour = {}) => this.setBehaviour(behaviour),
    };
  }
}

export { Text, ALLOWED_TAGS, prefersReducedMotion };
