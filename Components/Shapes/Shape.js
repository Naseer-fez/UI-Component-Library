const SVG_NS = 'http://www.w3.org/2000/svg';
let uidCounter = 0;

/**
 * Creates an SVG namespace element with attributes.
 * @param {string} tag
 * @param {Record<string, string|number>} [attrs]
 * @returns {SVGElement}
 */
function createSvgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  return node;
}

/**
 * Resolves theme-aware default stroke color.
 * @returns {'#ffffff' | '#111111'}
 */
function getDefaultBorderColor() {
  if (typeof document === 'undefined') return '#111111';
  const docEl = document.documentElement;
  const bodyEl = document.body;
  const mql =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false;
  const isDark =
    docEl?.dataset?.theme === 'dark' || Boolean(bodyEl?.classList?.contains('dark')) || mql;
  return isDark ? '#ffffff' : '#111111';
}

/**
 * Converts a degree angle to SVG linearGradient x1/y1/x2/y2 percentages.
 * @param {number} angleDeg
 * @returns {{ x1: string, y1: string, x2: string, y2: string }}
 */
function angleToLinearCoords(angleDeg) {
  const rad = ((Number(angleDeg) || 0) * Math.PI) / 180;
  const x = Math.cos(rad);
  const y = Math.sin(rad);
  return {
    x1: `${Math.round((0.5 - x * 0.5) * 100)}%`,
    y1: `${Math.round((0.5 - y * 0.5) * 100)}%`,
    x2: `${Math.round((0.5 + x * 0.5) * 100)}%`,
    y2: `${Math.round((0.5 + y * 0.5) * 100)}%`,
  };
}

/**
 * Base Shape class owning the visual surface lifecycle (fill, stroke, shadow,
 * rotation, viewBox padding, CSS-vs-SVG hybrid rendering, and in-place DOM updates).
 *
 * Subclasses override only geometry & policy hooks:
 * - `static shapeName`
 * - `getSegmentCount()`
 * - `getAspectPolicy()` ('free' | '1:1')
 * - `getSafePadding(w, h)`
 * - `buildGeometry(w, h, shapeConfig)`
 * - `supportsCssMode()` / `applyCssSurface(hostEl, w, h, eff)` (optional)
 */
class Shape {
  static shapeName = 'shape';

  /**
   * @param {object} [options={}]
   * @param {string} [options.classPrefix='fw-shape']
   * @param {string} [options.idPrefix]
   * @param {number} [options.pad=28]
   */
  constructor(options = {}) {
    this._classPrefix =
      typeof options.classPrefix === 'string' && options.classPrefix.trim()
        ? options.classPrefix.trim()
        : 'fw-shape';
    const shapeKey = this.constructor.shapeName || 'shape';
    this._idPrefix =
      typeof options.idPrefix === 'string' && options.idPrefix.trim()
        ? options.idPrefix.trim()
        : `fw-${shapeKey}`;

    const uid = ++uidCounter;
    this._gradId = `${this._idPrefix}-grad-${uid}`;
    this._radialGradId = `${this._idPrefix}-rgrad-${uid}`;
    this._patternId = `${this._idPrefix}-pat-${uid}`;
    this._clipId = `${this._idPrefix}-clip-${uid}`;
    this._shimmerGradId = `${this._idPrefix}-shim-${uid}`;
    this._spotGradId = `${this._idPrefix}-spot-${uid}`;

    this._pad = Number.isFinite(Number(options.pad)) ? Math.max(0, Number(options.pad)) : 28;
    this._hostEl = null;
    this._insertBeforeEl = null;
    this._contentEl = null;
    this._rippleHostEl = null;
    this._mode = null; // 'css' | 'svg'
    this._destroyed = false;

    // SVG nodes (created lazily only when SVG mode is needed)
    this._svg = null;
    this._glassEl = null;
    this._edgePathEls = [];

    this._state = {
      shape: {
        cornerRadius: 10,
        angle: 0,
        rotateText: false,
        morphOnHover: null,
        pad: this._pad,
      },
      fill: {
        type: 'linear',
        color: '#2563eb',
        stops: null,
        angle: 135,
        glass: false,
        pattern: null,
        shimmer: null,
        spotlight: null,
        bevel: false,
      },
      stroke: {
        colors: null,
        widths: null,
        dashArray: null,
        dashOffset: null,
        marchingAnts: false,
        glow: '',
      },
      shadow: { value: '' },
    };

    // Track CSS-mode styles written to host so switching CSS -> SVG cleans only Shape styles
    this._cssAppliedProps = new Set();
  }

  /** @returns {number} Number of border segments for stroke normalization. */
  getSegmentCount() {
    return 1;
  }

  /** @returns {'free'|'1:1'} Aspect ratio enforcement policy. */
  getAspectPolicy() {
    return 'free';
  }

  /**
   * Returns safe inner padding so component content does not clip against edges.
   * @param {number} _w
   * @param {number} _h
   * @returns {{ top: number, right: number, bottom: number, left: number }}
   */
  getSafePadding(_w, _h) {
    return { top: 10, right: 16, bottom: 10, left: 16 };
  }

  /**
   * Indicates whether this shape can render natively in pure CSS when simple visuals are used.
   * @returns {boolean}
   */
  supportsCssMode() {
    return false;
  }

  /**
   * Builds SVG path geometry for `(w, h)` and current shape config.
   * @param {number} w
   * @param {number} h
   * @param {object} _shapeConfig
   * @returns {{ fillPath: string, edges: string[], clipPath?: string, bevelPath?: string }}
   */
  buildGeometry(w, h, _shapeConfig = {}) {
    const d = `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z`;
    return { fillPath: d, edges: [d] };
  }

  /**
   * Optional hook for CSS-capable shapes to style `hostEl` directly in CSS mode.
   * @param {HTMLElement} hostEl
   * @param {number} w
   * @param {number} h
   * @param {object} eff
   */
  applyCssSurface(hostEl, w, h, eff) {
    const color = eff.stroke.colors[0] || getDefaultBorderColor();
    const width = eff.stroke.widths[0] ?? 0;
    this._setHostSurfaceStyle(hostEl, 'background', eff.fill.color || '#2563eb');
    this._setHostSurfaceStyle(hostEl, 'border', width > 0 ? `${width}px solid ${color}` : 'none');
    this._setHostSurfaceStyle(hostEl, 'boxShadow', eff.shadow || '');
  }

  /**
   * Mounts this Shape onto a host element.
   * @param {HTMLElement} hostEl
   * @param {object} [refs={}]
   * @param {HTMLElement|null} [refs.insertBefore]
   * @param {HTMLElement|null} [refs.contentEl]
   * @param {HTMLElement|null} [refs.rippleHostEl]
   */
  mount(hostEl, refs = {}) {
    this._hostEl = hostEl;
    this._insertBeforeEl = refs.insertBefore ?? null;
    this._contentEl = refs.contentEl ?? null;
    this._rippleHostEl = refs.rippleHostEl ?? null;
  }

  /**
   * Unmounts SVG/glass DOM nodes and clears surface CSS styles without destroying the host element.
   */
  unmount() {
    if (this._hostEl) {
      this._clearHostSurfaceStyles(this._hostEl);
      this._hostEl.classList.remove(
        'fw-shape--css',
        'fw-shape--svg',
        'fw-shape--shimmer-always',
        'fw-shape--shimmer-hover',
        'fw-shape--marching-ants',
        `${this._classPrefix}--shimmer-always`,
        `${this._classPrefix}--shimmer-hover`,
        `${this._classPrefix}--marching-ants`
      );
    }
    if (this._rippleHostEl) {
      this._rippleHostEl.style.clipPath = '';
      this._rippleHostEl.style.borderRadius = '';
      this._rippleHostEl.style.transform = '';
    }
    if (this._contentEl) {
      this._contentEl.style.transform = '';
    }
    if (this._svg && this._svg.parentNode) {
      this._svg.parentNode.removeChild(this._svg);
    }
    if (this._glassEl && this._glassEl.parentNode) {
      this._glassEl.parentNode.removeChild(this._glassEl);
    }
    this._svg = null;
    this._glassEl = null;
    this._edgePathEls = [];
    this._mode = null;
    this._hostEl = null;
  }

  _classPair(suffix) {
    const base = `fw-shape__${suffix}`;
    if (this._classPrefix === 'fw-shape') return base;
    return `${base} ${this._classPrefix}__${suffix}`;
  }

  _setHostSurfaceStyle(hostEl, prop, value) {
    if (!hostEl || !hostEl.style) return;
    hostEl.style[prop] = value;
    if (value) {
      this._cssAppliedProps.add(prop);
    } else {
      this._cssAppliedProps.delete(prop);
    }
  }

  _clearHostSurfaceStyles(hostEl) {
    if (!hostEl || !hostEl.style) return;
    for (const prop of this._cssAppliedProps) {
      hostEl.style[prop] = '';
    }
    this._cssAppliedProps.clear();
  }

  processShape(incoming) {
    if (!incoming || typeof incoming !== 'object') return;
    const s = this._state.shape;
    if (incoming.cornerRadius !== undefined) {
      if (Array.isArray(incoming.cornerRadius)) {
        s.cornerRadius = incoming.cornerRadius.map((v) => Math.max(0, Number(v) || 0));
      } else {
        const r = Number(incoming.cornerRadius);
        s.cornerRadius = Number.isFinite(r) ? Math.max(0, r) : 10;
      }
    }
    if (incoming.angle !== undefined) {
      const ang = Number(incoming.angle);
      s.angle = Number.isFinite(ang) ? ang : 0;
    }
    if (incoming.rotateText !== undefined) {
      s.rotateText = Boolean(incoming.rotateText);
    } else if (incoming.rotateContent !== undefined) {
      s.rotateText = Boolean(incoming.rotateContent);
    }
    if (incoming.morphOnHover !== undefined) {
      s.morphOnHover = incoming.morphOnHover;
    }
    if (incoming.pad !== undefined && Number.isFinite(Number(incoming.pad))) {
      this._pad = Math.max(0, Number(incoming.pad));
      s.pad = this._pad;
    }
  }

  processFill(incoming) {
    if (incoming === undefined) return;
    if (typeof incoming === 'string') {
      this._state.fill = {
        ...this._state.fill,
        color: incoming,
        stops: null,
      };
      return;
    }
    if (incoming && typeof incoming === 'object') {
      const next = { ...this._state.fill };
      if (incoming.type === 'radial' || incoming.type === 'linear') next.type = incoming.type;
      if (incoming.color !== undefined) {
        next.color = incoming.color;
        if (incoming.stops === undefined) next.stops = null;
      }
      if (Array.isArray(incoming.stops)) next.stops = incoming.stops;
      if (incoming.angle !== undefined && Number.isFinite(Number(incoming.angle))) {
        next.angle = Number(incoming.angle);
      }
      if (incoming.glass !== undefined) next.glass = Boolean(incoming.glass);
      if (incoming.pattern !== undefined) next.pattern = incoming.pattern;
      if (incoming.shimmer !== undefined) next.shimmer = incoming.shimmer;
      if (incoming.spotlight !== undefined) next.spotlight = incoming.spotlight;
      if (incoming.bevel !== undefined) next.bevel = Boolean(incoming.bevel);
      this._state.fill = next;
    }
  }

  /**
   * Normalizes a single scalar or array across `segCount` segments with fallback padding.
   * @param {unknown} raw
   * @param {number} segCount
   * @param {unknown} fallback
   * @param {Function} [coerce]
   * @returns {Array}
   */
  _normalizeSegmentProp(raw, segCount, fallback, coerce = (v) => v) {
    const resolveFallback = typeof fallback === 'function' ? fallback : () => fallback;
    if (Array.isArray(raw)) {
      return Array.from({ length: segCount }, (_, i) => {
        const val = raw[i];
        return val !== undefined && val !== null ? coerce(val) : resolveFallback(i);
      });
    }
    if (raw !== undefined && raw !== null) {
      const coerced = coerce(raw);
      return Array.from({ length: segCount }, () => coerced);
    }
    return Array.from({ length: segCount }, (_, i) => resolveFallback(i));
  }

  processStroke(incoming) {
    const segCount = Math.max(1, this.getSegmentCount());
    const defaultColor = getDefaultBorderColor();
    const rawColors = incoming?.colors !== undefined ? incoming.colors : this._state.stroke.colors;
    const rawWidths = incoming?.widths !== undefined ? incoming.widths : this._state.stroke.widths;
    const rawDash =
      incoming?.dashArray !== undefined ? incoming.dashArray : this._state.stroke.dashArray;
    const rawOffset =
      incoming?.dashOffset !== undefined ? incoming.dashOffset : this._state.stroke.dashOffset;

    const colors = this._normalizeSegmentProp(rawColors, segCount, defaultColor, (v) => String(v));
    const widths = this._normalizeSegmentProp(rawWidths, segCount, 2, (v) =>
      Math.max(0, Number(v) || 0)
    );
    const dashArray = this._normalizeSegmentProp(rawDash, segCount, '', (v) => String(v ?? ''));
    const dashOffset = this._normalizeSegmentProp(rawOffset, segCount, 0, (v) => Number(v) || 0);

    const marchingAnts =
      incoming?.marchingAnts !== undefined
        ? Boolean(incoming.marchingAnts)
        : this._state.stroke.marchingAnts;
    const glow = incoming?.glow !== undefined ? incoming.glow : this._state.stroke.glow;

    this._state.stroke = { colors, widths, dashArray, dashOffset, marchingAnts, glow };
  }

  processShadow(incoming) {
    if (incoming === undefined) return;
    if (typeof incoming === 'string') {
      this._state.shadow.value = incoming;
    } else if (incoming && typeof incoming === 'object' && incoming.value !== undefined) {
      this._state.shadow.value = String(incoming.value || '');
    }
  }

  /**
   * Computes effective visuals by layering optional interaction/state overlays over base state.
   * @param {object} [stateCtx={}]
   * @param {'default'|'hover'|'active'} [stateCtx.interactionState='default']
   * @param {boolean} [stateCtx.isPressed=false]
   * @param {object} [stateCtx.states={}]
   */
  getEffectiveVisuals(stateCtx = {}) {
    const segCount = Math.max(1, this.getSegmentCount());
    const baseStroke = this._state.stroke;
    const defaultColor = getDefaultBorderColor();
    const eff = {
      fill: { ...this._state.fill },
      stroke: {
        colors: baseStroke.colors
          ? [...baseStroke.colors]
          : Array.from({ length: segCount }, () => defaultColor),
        widths: baseStroke.widths
          ? [...baseStroke.widths]
          : Array.from({ length: segCount }, () => 2),
        dashArray: baseStroke.dashArray
          ? [...baseStroke.dashArray]
          : Array.from({ length: segCount }, () => ''),
        dashOffset: baseStroke.dashOffset
          ? [...baseStroke.dashOffset]
          : Array.from({ length: segCount }, () => 0),
        marchingAnts: baseStroke.marchingAnts,
        glow: baseStroke.glow,
      },
      shadow: this._state.shadow.value,
      shape: { ...this._state.shape },
    };

    const applyOverlay = (overlay) => {
      if (!overlay || typeof overlay !== 'object') return;
      if (typeof overlay.fill === 'string') {
        eff.fill.color = overlay.fill;
        eff.fill.stops = null;
      } else if (overlay.fill && typeof overlay.fill === 'object') {
        eff.fill = { ...eff.fill, ...overlay.fill };
      }
      if (overlay.stroke && typeof overlay.stroke === 'object') {
        if (overlay.stroke.colors !== undefined) {
          eff.stroke.colors = this._normalizeSegmentProp(
            overlay.stroke.colors,
            segCount,
            (i) => eff.stroke.colors[i] ?? defaultColor,
            (v) => String(v)
          );
        }
        if (overlay.stroke.widths !== undefined) {
          eff.stroke.widths = this._normalizeSegmentProp(
            overlay.stroke.widths,
            segCount,
            (i) => eff.stroke.widths[i] ?? 2,
            (v) => Math.max(0, Number(v) || 0)
          );
        }
      }
      if (typeof overlay.shadow === 'string') eff.shadow = overlay.shadow;
      else if (overlay.shadow?.value !== undefined) eff.shadow = overlay.shadow.value;
    };

    const states = stateCtx.states || {};
    if (stateCtx.isPressed && states.selected) {
      applyOverlay(states.selected);
    }
    if (stateCtx.interactionState === 'hover') {
      if (eff.shape.morphOnHover) {
        if (eff.shape.morphOnHover === true && typeof eff.shape.arcDepth === 'number') {
          eff.shape.arcDepth = Math.max(0, eff.shape.arcDepth - 0.08);
        } else if (typeof eff.shape.morphOnHover === 'object') {
          Object.assign(eff.shape, eff.shape.morphOnHover);
        }
      }
      if (states.hover) applyOverlay(states.hover);
    }
    if (stateCtx.interactionState === 'active' && states.active) {
      applyOverlay(states.active);
    }

    return eff;
  }

  /**
   * Determines whether the current effective visuals can be rendered in pure CSS.
   * @param {object} eff
   * @returns {boolean}
   */
  _canUseCssMode(eff) {
    if (!this.supportsCssMode()) return false;
    if (eff.shape.angle) return false;
    const f = eff.fill;
    if (
      (Array.isArray(f.stops) && f.stops.length > 0) ||
      f.pattern ||
      f.shimmer ||
      f.spotlight ||
      f.bevel ||
      f.glass
    ) {
      return false;
    }
    const s = eff.stroke;
    if (s.marchingAnts || s.glow) return false;
    if (s.dashArray.some((d) => Boolean(d))) return false;
    if (new Set(s.colors).size > 1 || new Set(s.widths).size > 1) return false;
    return true;
  }

  _ensureSvgDom() {
    if (this._svg) return;

    this._glassEl = document.createElement('span');
    this._glassEl.className = this._classPair('glass');
    this._glassEl.setAttribute('aria-hidden', 'true');
    this._glassEl.hidden = true;

    this._svg = createSvgEl('svg', {
      class: this._classPair('svg'),
      'aria-hidden': 'true',
    });

    this._defs = createSvgEl('defs');

    this._linearGrad = createSvgEl('linearGradient', {
      id: this._gradId,
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
    });
    this._radialGrad = createSvgEl('radialGradient', {
      id: this._radialGradId,
      cx: '50%',
      cy: '45%',
      r: '65%',
    });
    this._pattern = createSvgEl('pattern', {
      id: this._patternId,
      patternUnits: 'userSpaceOnUse',
      width: '12',
      height: '12',
    });
    this._clipPath = createSvgEl('clipPath', { id: this._clipId });
    this._clipShapeEl = createSvgEl('path');
    this._clipPath.appendChild(this._clipShapeEl);

    this._shimmerGrad = createSvgEl('linearGradient', {
      id: this._shimmerGradId,
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '0%',
    });
    this._shimmerGrad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': 'transparent' }));
    this._shimmerStopMid = createSvgEl('stop', {
      offset: '50%',
      'stop-color': 'rgba(255,255,255,0.35)',
    });
    this._shimmerGrad.appendChild(this._shimmerStopMid);
    this._shimmerGrad.appendChild(
      createSvgEl('stop', { offset: '100%', 'stop-color': 'transparent' })
    );

    this._spotGrad = createSvgEl('radialGradient', {
      id: this._spotGradId,
      cx: '50%',
      cy: '50%',
      r: '45%',
    });
    this._spotStopInner = createSvgEl('stop', {
      offset: '0%',
      'stop-color': 'rgba(255,255,255,0.32)',
    });
    this._spotStopOuter = createSvgEl('stop', { offset: '100%', 'stop-color': 'transparent' });
    this._spotGrad.appendChild(this._spotStopInner);
    this._spotGrad.appendChild(this._spotStopOuter);

    this._defs.appendChild(this._linearGrad);
    this._defs.appendChild(this._radialGrad);
    this._defs.appendChild(this._pattern);
    this._defs.appendChild(this._clipPath);
    this._defs.appendChild(this._shimmerGrad);
    this._defs.appendChild(this._spotGrad);
    this._svg.appendChild(this._defs);

    this._fillPathEl = createSvgEl('path', {
      class: this._classPair('fill'),
      stroke: 'none',
    });
    this._patternPathEl = createSvgEl('path', {
      class: this._classPair('pattern'),
      stroke: 'none',
      'pointer-events': 'none',
    });
    this._patternPathEl.style.display = 'none';

    this._clippedEffectsGroup = createSvgEl('g', {
      'clip-path': `url(#${this._clipId})`,
      'pointer-events': 'none',
    });
    this._shimmerRectEl = createSvgEl('rect', {
      class: this._classPair('shimmer-rect'),
      fill: `url(#${this._shimmerGradId})`,
      x: '0',
      y: '0',
    });
    this._shimmerRectEl.style.display = 'none';

    this._spotRectEl = createSvgEl('rect', {
      class: this._classPair('spot-rect'),
      fill: `url(#${this._spotGradId})`,
      x: '0',
      y: '0',
    });
    this._spotRectEl.style.display = 'none';

    this._clippedEffectsGroup.appendChild(this._shimmerRectEl);
    this._clippedEffectsGroup.appendChild(this._spotRectEl);

    this._bevelPathEl = createSvgEl('path', {
      class: this._classPair('bevel'),
      fill: 'none',
      stroke: 'rgba(255, 255, 255, 0.32)',
      'stroke-width': '1.5',
      'stroke-linecap': 'round',
      'pointer-events': 'none',
    });
    this._bevelPathEl.style.display = 'none';

    this._svg.appendChild(this._fillPathEl);
    this._svg.appendChild(this._patternPathEl);
    this._svg.appendChild(this._clippedEffectsGroup);
    this._svg.appendChild(this._bevelPathEl);

    const segCount = Math.max(1, this.getSegmentCount());
    this._edgePathEls = Array.from({ length: segCount }, (_, idx) => {
      const edge = createSvgEl('path', {
        class: `${this._classPair('edge')} fw-shape__edge--${idx} ${this._classPrefix}__edge--${idx}`,
        fill: 'none',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      });
      this._svg.appendChild(edge);
      return edge;
    });

    if (this._hostEl) {
      if (this._insertBeforeEl && this._insertBeforeEl.parentNode === this._hostEl) {
        this._hostEl.insertBefore(this._svg, this._insertBeforeEl);
        this._hostEl.insertBefore(this._glassEl, this._svg);
      } else {
        this._hostEl.insertBefore(this._svg, this._hostEl.firstChild);
        this._hostEl.insertBefore(this._glassEl, this._svg);
      }
    }
  }

  _updateGradientStops(gradEl, stops) {
    while (gradEl.children.length > stops.length) {
      gradEl.removeChild(gradEl.lastChild);
    }
    stops.forEach((s, idx) => {
      let stopEl = gradEl.children[idx];
      if (!stopEl) {
        stopEl = createSvgEl('stop');
        gradEl.appendChild(stopEl);
      }
      stopEl.setAttribute('offset', s.offset || '0%');
      stopEl.setAttribute('stop-color', s.color || '#2563eb');
    });
  }

  _updatePattern(patternCfg, geom) {
    if (!patternCfg) {
      this._patternPathEl.style.display = 'none';
      return;
    }
    const type = typeof patternCfg === 'string' ? patternCfg : patternCfg.type || 'stripes';
    const color = (typeof patternCfg === 'object' && patternCfg.color) || 'rgba(255,255,255,0.22)';
    const size = Math.max(4, Number((typeof patternCfg === 'object' && patternCfg.size) || 10));

    this._pattern.setAttribute('width', String(size));
    this._pattern.setAttribute('height', String(size));
    while (this._pattern.firstChild) this._pattern.removeChild(this._pattern.firstChild);

    if (type === 'dots') {
      this._pattern.appendChild(
        createSvgEl('circle', {
          cx: size / 2,
          cy: size / 2,
          r: Math.max(1, size * 0.18),
          fill: color,
        })
      );
    } else if (type === 'grid') {
      this._pattern.appendChild(
        createSvgEl('path', {
          d: `M ${size} 0 L 0 0 0 ${size}`,
          fill: 'none',
          stroke: color,
          'stroke-width': '1',
        })
      );
    } else {
      this._pattern.appendChild(
        createSvgEl('path', {
          d: `M 0 ${size} L ${size} 0`,
          stroke: color,
          'stroke-width': Math.max(1, size * 0.2),
        })
      );
    }

    this._patternPathEl.style.display = '';
    this._patternPathEl.setAttribute('d', geom.fillPath);
    this._patternPathEl.setAttribute('fill', `url(#${this._patternId})`);
  }

  /**
   * Updates spotlight radial gradient center on pointer move.
   * @param {number} normX
   * @param {number} normY
   */
  updateSpotlight(normX, normY) {
    if (!this._state.fill.spotlight || !this._spotGrad) return;
    this._spotGrad.setAttribute('cx', `${Math.round(normX * 100)}%`);
    this._spotGrad.setAttribute('cy', `${Math.round(normY * 100)}%`);
  }

  /** @returns {'css'|'svg'|null} */
  getRenderMode() {
    return this._mode;
  }

  /**
   * Renders the shape onto its mounted host element in place (auto-selecting CSS or SVG mode).
   * @param {number} w
   * @param {number} h
   * @param {object} [stateCtx={}]
   */
  render(w, h, stateCtx = {}) {
    if (this._destroyed || !this._hostEl) return;
    const eff = this.getEffectiveVisuals(stateCtx);
    const useCss = this._canUseCssMode(eff);

    if (useCss) {
      this._renderCssMode(w, h, eff);
    } else {
      this._renderSvgMode(w, h, eff, stateCtx);
    }
  }

  _renderCssMode(w, h, eff) {
    this._mode = 'css';
    this._hostEl.classList.add('fw-shape--css');
    this._hostEl.classList.remove(
      'fw-shape--svg',
      'fw-shape--shimmer-always',
      'fw-shape--shimmer-hover',
      'fw-shape--marching-ants',
      `${this._classPrefix}--shimmer-always`,
      `${this._classPrefix}--shimmer-hover`,
      `${this._classPrefix}--marching-ants`
    );

    if (this._svg) this._svg.style.display = 'none';
    if (this._glassEl) {
      this._glassEl.hidden = true;
      this._glassEl.style.clipPath = '';
    }
    if (this._contentEl) this._contentEl.style.transform = '';

    this.applyCssSurface(this._hostEl, w, h, eff);

    if (this._rippleHostEl) {
      this._rippleHostEl.style.clipPath = '';
      this._rippleHostEl.style.transform = '';
      this._rippleHostEl.style.borderRadius = this._hostEl.style.borderRadius || '';
    }
  }

  _renderSvgMode(w, h, eff, stateCtx) {
    this._mode = 'svg';
    this._clearHostSurfaceStyles(this._hostEl);
    this._hostEl.classList.add('fw-shape--svg');
    this._hostEl.classList.remove('fw-shape--css');

    this._ensureSvgDom();
    this._svg.style.display = '';

    const pad = this._pad;
    const { angle, rotateText } = eff.shape;

    this._svg.setAttribute('viewBox', `${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`);
    this._svg.style.left = `${-pad}px`;
    this._svg.style.top = `${-pad}px`;
    this._svg.style.width = `${w + pad * 2}px`;
    this._svg.style.height = `${h + pad * 2}px`;
    this._svg.style.transform = angle ? `rotate(${angle}deg)` : '';
    if (this._contentEl) {
      this._contentEl.style.transform = rotateText && angle ? `rotate(${angle}deg)` : '';
    }

    const filters = [];
    if (eff.shadow) filters.push(`drop-shadow(${eff.shadow})`);
    if (eff.stroke.glow) {
      const glowVal =
        typeof eff.stroke.glow === 'string'
          ? eff.stroke.glow
          : '0 0 8px rgba(56, 189, 248, 0.75)';
      filters.push(`drop-shadow(${glowVal})`);
    }
    this._svg.style.filter = filters.join(' ');

    let fillAttr = eff.fill.color || '#2563eb';
    let activeGradId = this._gradId;
    if (Array.isArray(eff.fill.stops) && eff.fill.stops.length > 0) {
      if (eff.fill.type === 'radial') {
        this._updateGradientStops(this._radialGrad, eff.fill.stops);
        activeGradId = this._radialGradId;
      } else {
        const coords = angleToLinearCoords(eff.fill.angle ?? 135);
        this._linearGrad.setAttribute('x1', coords.x1);
        this._linearGrad.setAttribute('y1', coords.y1);
        this._linearGrad.setAttribute('x2', coords.x2);
        this._linearGrad.setAttribute('y2', coords.y2);
        this._updateGradientStops(this._linearGrad, eff.fill.stops);
        activeGradId = this._gradId;
      }
      fillAttr = `url(#${activeGradId})`;
    }

    const geom = this.buildGeometry(w, h, eff.shape);

    this._fillPathEl.setAttribute('d', geom.fillPath);
    this._fillPathEl.setAttribute('fill', fillAttr);
    this._clipShapeEl.setAttribute('d', geom.fillPath);

    if (this._rippleHostEl) {
      this._rippleHostEl.style.borderRadius = '';
      this._rippleHostEl.style.clipPath = `path('${geom.clipPath || geom.fillPath}')`;
      this._rippleHostEl.style.transform = angle ? `rotate(${angle}deg)` : '';
    }

    if (eff.fill.glass) {
      this._glassEl.hidden = false;
      this._glassEl.style.clipPath = `path('${geom.clipPath || geom.fillPath}')`;
      this._glassEl.style.transform = angle ? `rotate(${angle}deg)` : '';
    } else {
      this._glassEl.hidden = true;
      this._glassEl.style.clipPath = '';
    }

    this._updatePattern(eff.fill.pattern, geom);

    if (eff.fill.shimmer) {
      const shimCfg = typeof eff.fill.shimmer === 'object' ? eff.fill.shimmer : {};
      this._shimmerStopMid.setAttribute('stop-color', shimCfg.color || 'rgba(255,255,255,0.35)');
      this._shimmerRectEl.style.display = '';
      this._shimmerRectEl.setAttribute('width', String(Math.max(40, w * 0.45)));
      this._shimmerRectEl.setAttribute('height', String(h));
      const always = shimCfg.trigger === 'always';
      this._hostEl.classList.toggle('fw-shape--shimmer-always', always);
      this._hostEl.classList.toggle('fw-shape--shimmer-hover', !always);
      if (this._classPrefix !== 'fw-shape') {
        this._hostEl.classList.toggle(`${this._classPrefix}--shimmer-always`, always);
        this._hostEl.classList.toggle(`${this._classPrefix}--shimmer-hover`, !always);
      }
    } else {
      this._shimmerRectEl.style.display = 'none';
      this._hostEl.classList.remove(
        'fw-shape--shimmer-always',
        'fw-shape--shimmer-hover',
        `${this._classPrefix}--shimmer-always`,
        `${this._classPrefix}--shimmer-hover`
      );
    }

    if (eff.fill.spotlight) {
      const spotCfg = typeof eff.fill.spotlight === 'object' ? eff.fill.spotlight : {};
      this._spotStopInner.setAttribute('stop-color', spotCfg.color || 'rgba(255,255,255,0.32)');
      if (spotCfg.radius) this._spotGrad.setAttribute('r', String(spotCfg.radius));
      this._spotRectEl.style.display = stateCtx.interactionState === 'hover' ? '' : 'none';
      this._spotRectEl.setAttribute('width', String(w));
      this._spotRectEl.setAttribute('height', String(h));
    } else {
      this._spotRectEl.style.display = 'none';
    }

    if (eff.fill.bevel) {
      const bevelD = geom.bevelPath || geom.edges?.[0] || geom.fillPath;
      this._bevelPathEl.style.display = '';
      this._bevelPathEl.setAttribute('d', bevelD);
    } else {
      this._bevelPathEl.style.display = 'none';
    }

    const marching = Boolean(eff.stroke.marchingAnts);
    this._hostEl.classList.toggle('fw-shape--marching-ants', marching);
    if (this._classPrefix !== 'fw-shape') {
      this._hostEl.classList.toggle(`${this._classPrefix}--marching-ants`, marching);
    }

    const edges = geom.edges || [];
    edges.forEach((d, i) => {
      const edgeEl = this._edgePathEls[i];
      if (!edgeEl) return;
      if (eff.stroke.widths[i] <= 0) {
        edgeEl.style.display = 'none';
        return;
      }
      edgeEl.style.display = '';
      edgeEl.setAttribute('d', d);
      const col =
        eff.stroke.colors[i] === 'gradient' ? `url(#${activeGradId})` : eff.stroke.colors[i];
      edgeEl.setAttribute('stroke', col);
      edgeEl.setAttribute('stroke-width', String(eff.stroke.widths[i]));
      if (eff.stroke.dashArray[i]) {
        edgeEl.setAttribute('stroke-dasharray', eff.stroke.dashArray[i]);
      } else {
        edgeEl.removeAttribute('stroke-dasharray');
      }
      if (eff.stroke.dashOffset[i]) {
        edgeEl.setAttribute('stroke-dashoffset', String(eff.stroke.dashOffset[i]));
      } else {
        edgeEl.removeAttribute('stroke-dashoffset');
      }
    });
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this.unmount();
  }
}

export { Shape, createSvgEl, getDefaultBorderColor, angleToLinearCoords };
