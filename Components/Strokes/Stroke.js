const SVG_NS = 'http://www.w3.org/2000/svg';

function createStrokeSvgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  return node;
}

/**
 * Deterministic pseudo-random generator in [0, 1) so organic strokes (brush, vapour, oil)
 * render consistently across frames without flickering.
 */
function seededRandom(seed) {
  let s = (Math.floor(seed) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Base Stroke class representing a reusable stroke style for any Shape.
 * Subclasses implement `renderEdge(groupEl, ctx)` to draw parametric SVG geometry
 * along an arbitrary SVG path `d`.
 */
class Stroke {
  static strokeName = 'solid';

  /**
   * @param {object} [options={}]
   */
  constructor(options = {}) {
    this._options = Stroke.normalizeOptions(options);
  }

  /**
   * Normalizes stroke configuration options.
   * @param {object} [options={}]
   * @returns {object}
   */
  static normalizeOptions(options = {}) {
    if (!options || typeof options !== 'object') return {};
    const out = { ...options };
    if (out.inverse !== undefined) out.inverse = Boolean(out.inverse);
    if (out.radius !== undefined) {
      const r = Number(out.radius);
      out.radius = Number.isFinite(r) ? Math.max(0, r) : undefined;
    }
    if (out.amplitude !== undefined) {
      const a = Number(out.amplitude);
      out.amplitude = Number.isFinite(a) ? Math.max(0.5, a) : undefined;
    }
    if (out.frequency !== undefined) {
      const f = Number(out.frequency);
      out.frequency = Number.isFinite(f) ? Math.max(2, f) : undefined;
    }
    if (out.gap !== undefined) {
      const g = Number(out.gap);
      out.gap = Number.isFinite(g) ? Math.max(0, g) : undefined;
    }
    if (out.strands !== undefined) {
      const s = Number(out.strands);
      out.strands = Number.isFinite(s) ? Math.max(1, Math.round(s)) : undefined;
    }
    if (out.density !== undefined) {
      const d = Number(out.density);
      out.density = Number.isFinite(d) ? Math.max(0.1, d) : undefined;
    }
    if (out.shape !== undefined) {
      out.shape = String(out.shape).trim().toLowerCase() || 'circle';
    }
    return out;
  }

  /** @returns {string} Single-word lowercase stroke type name. */
  getType() {
    return this.constructor.strokeName;
  }

  /** @returns {object} Copy of normalized stroke options. */
  getOptions() {
    return { ...this._options };
  }

  /** @returns {object} Serializable stroke config object for Shape.processStroke(). */
  toConfig() {
    return {
      ...this._options,
      type: this.getType(),
    };
  }

  /**
   * Whether this stroke requires SVG rendering mode (true for all non-solid strokes).
   * @returns {boolean}
   */
  isSvgRequired() {
    return this.getType() !== 'solid';
  }

  /**
   * Renders this stroke onto `groupEl` for a single edge path `d`.
   * @param {SVGGElement} groupEl
   * @param {object} ctx
   * @param {string} ctx.d - Edge SVG path data
   * @param {string} ctx.color - Resolved stroke color or url(#grad)
   * @param {number} ctx.width - Resolved stroke width
   * @param {string} [ctx.dashArray]
   * @param {number} [ctx.dashOffset]
   * @param {number} [ctx.edgeIndex]
   * @param {Function} [ctx.resolveShape] - Optional ShapeRegistry.get resolver
   */
  renderEdge(groupEl, ctx) {
    const attrs = {
      d: ctx.d,
      fill: 'none',
      stroke: ctx.color,
      'stroke-width': String(ctx.width),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'vector-effect': 'non-scaling-stroke',
    };
    if (ctx.dashArray) attrs['stroke-dasharray'] = ctx.dashArray;
    if (ctx.dashOffset) attrs['stroke-dashoffset'] = String(ctx.dashOffset);
    groupEl.appendChild(createStrokeSvgEl('path', attrs));
  }
}

export { Stroke, createStrokeSvgEl, seededRandom };
