import { Shape } from './Shape.js';
import { pointAlong } from './PolygonShape.js';

/**
 * Shared base class for curved silhouettes (Circle, Oval, Pill, Pizza).
 */
class CurvedShape extends Shape {
  static shapeName = 'curved';

  /**
   * Generates a 4-quadrant closed ellipse/circle fill path and 4 arc edges.
   * @param {number} cx
   * @param {number} cy
   * @param {number} rx
   * @param {number} ry
   * @returns {{ fillPath: string, edges: string[] }}
   */
  _buildEllipseSegments(cx, cy, rx, ry) {
    const top = { x: cx, y: cy - ry };
    const right = { x: cx + rx, y: cy };
    const bottom = { x: cx, y: cy + ry };
    const left = { x: cx - rx, y: cy };

    const fillPath = [
      `M ${top.x} ${top.y}`,
      `A ${rx} ${ry} 0 0 1 ${right.x} ${right.y}`,
      `A ${rx} ${ry} 0 0 1 ${bottom.x} ${bottom.y}`,
      `A ${rx} ${ry} 0 0 1 ${left.x} ${left.y}`,
      `A ${rx} ${ry} 0 0 1 ${top.x} ${top.y}`,
      'Z',
    ].join(' ');

    const edges = [
      `M ${top.x} ${top.y} A ${rx} ${ry} 0 0 1 ${right.x} ${right.y}`,
      `M ${right.x} ${right.y} A ${rx} ${ry} 0 0 1 ${bottom.x} ${bottom.y}`,
      `M ${bottom.x} ${bottom.y} A ${rx} ${ry} 0 0 1 ${left.x} ${left.y}`,
      `M ${left.x} ${left.y} A ${rx} ${ry} 0 0 1 ${top.x} ${top.y}`,
    ];

    return { fillPath, edges };
  }
}

class CircleShape extends CurvedShape {
  static shapeName = 'circle';

  getSegmentCount() {
    return 4;
  }

  getAspectPolicy() {
    return '1:1';
  }

  supportsCssMode() {
    return true;
  }

  getSafePadding(w, h) {
    const pad = Math.max(12, Math.round(Math.min(w, h) * 0.16));
    return { top: pad, right: pad, bottom: pad, left: pad };
  }

  buildGeometry(w, h) {
    const r = Math.min(w, h) / 2;
    return this._buildEllipseSegments(w / 2, h / 2, r, r);
  }

  applyCssSurface(hostEl, w, h, eff) {
    super.applyCssSurface(hostEl, w, h, eff);
    this._setHostSurfaceStyle(hostEl, 'borderRadius', '50%');
  }
}

class OvalShape extends CurvedShape {
  static shapeName = 'oval';

  getSegmentCount() {
    return 4;
  }

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.16),
      right: Math.round(w * 0.16),
      bottom: Math.round(h * 0.16),
      left: Math.round(w * 0.16),
    };
  }

  buildGeometry(w, h) {
    return this._buildEllipseSegments(w / 2, h / 2, w / 2, h / 2);
  }
}

class PillShape extends CurvedShape {
  static shapeName = 'pill';

  getSegmentCount() {
    return 4;
  }

  supportsCssMode() {
    return true;
  }

  getSafePadding(w, h) {
    const sidePad = Math.max(18, Math.round(Math.min(w, h) * 0.35));
    return { top: 8, right: sidePad, bottom: 8, left: sidePad };
  }

  buildGeometry(w, h) {
    const r = Math.min(w / 2, h / 2);
    const leftX = r;
    const rightX = Math.max(r, w - r);

    const fillPath = [
      `M ${leftX} 0`,
      `L ${rightX} 0`,
      `A ${r} ${r} 0 0 1 ${rightX} ${h}`,
      `L ${leftX} ${h}`,
      `A ${r} ${r} 0 0 1 ${leftX} 0`,
      'Z',
    ].join(' ');

    const edges = [
      `M ${leftX} 0 L ${rightX} 0`,
      `M ${rightX} 0 A ${r} ${r} 0 0 1 ${rightX} ${h}`,
      `M ${rightX} ${h} L ${leftX} ${h}`,
      `M ${leftX} ${h} A ${r} ${r} 0 0 1 ${leftX} 0`,
    ];

    return { fillPath, edges };
  }

  applyCssSurface(hostEl, w, h, eff) {
    super.applyCssSurface(hostEl, w, h, eff);
    this._setHostSurfaceStyle(hostEl, 'borderRadius', '9999px');
  }
}

/**
 * Normalizes cornerRadius into [leftRadius, rightRadius, tipRadius] clamped to bounds.
 * @param {number|number[]} cornerRadius
 * @param {number} w
 * @param {number} h
 * @returns {[number, number, number]}
 */
function normalizePizzaCornerRadii(cornerRadius, w, h) {
  const maxR = Math.min(w * 0.22, h * 0.22);
  const clampR = (val) => Math.max(0, Math.min(Number(val) || 0, maxR));
  if (Array.isArray(cornerRadius)) {
    return [
      clampR(cornerRadius[0] ?? 10),
      clampR(cornerRadius[1] ?? cornerRadius[0] ?? 10),
      clampR(cornerRadius[2] ?? cornerRadius[0] ?? 10),
    ];
  }
  const r = clampR(cornerRadius ?? 10);
  return [r, r, r];
}

/**
 * Generates parametric SVG path data for the pizza slice geometry.
 * @param {number} w
 * @param {number} h
 * @param {number|number[]} cornerRadius
 * @param {number} [arcDepth=0.18]
 * @returns {{ fillPath: string, leftEdge: string, centerTopArc: string, rightEdge: string, edges: string[], bevelPath: string }}
 */
function buildPizzaGeometry(w, h, cornerRadius, arcDepth = 0.18) {
  const depth = Math.max(0, Math.min(Number(arcDepth) ?? 0.18, 0.42));
  const topY = h * depth;
  const L = { x: 0, y: topY };
  const R = { x: w, y: topY };
  const B = { x: w / 2, y: h };
  const C = { x: w / 2, y: -topY };

  const [rL, rR, rB] = normalizePizzaCornerRadii(cornerRadius, w, h);

  if (rL === 0 && rR === 0 && rB === 0) {
    const leftEdge = `M ${B.x} ${B.y} L ${L.x} ${L.y}`;
    const centerTopArc = `M ${L.x} ${L.y} Q ${C.x} ${C.y} ${R.x} ${R.y}`;
    const rightEdge = `M ${R.x} ${R.y} L ${B.x} ${B.y}`;
    return {
      fillPath: `M ${L.x} ${L.y} Q ${C.x} ${C.y} ${R.x} ${R.y} L ${B.x} ${B.y} Z`,
      leftEdge,
      centerTopArc,
      rightEdge,
      edges: [leftEdge, centerTopArc, rightEdge],
      bevelPath: centerTopArc,
    };
  }

  const L_in = rL > 0 ? pointAlong(L, B, rL) : L;
  const L_out = rL > 0 ? pointAlong(L, C, rL) : L;
  const R_in = rR > 0 ? pointAlong(R, C, rR) : R;
  const R_out = rR > 0 ? pointAlong(R, B, rR) : R;
  const B_in = rB > 0 ? pointAlong(B, R, rB) : B;
  const B_out = rB > 0 ? pointAlong(B, L, rB) : B;

  const fillPath = [
    `M ${L_in.x} ${L_in.y}`,
    rL > 0 ? `Q ${L.x} ${L.y} ${L_out.x} ${L_out.y}` : '',
    `Q ${C.x} ${C.y} ${R_in.x} ${R_in.y}`,
    rR > 0 ? `Q ${R.x} ${R.y} ${R_out.x} ${R_out.y}` : '',
    `L ${B_in.x} ${B_in.y}`,
    rB > 0 ? `Q ${B.x} ${B.y} ${B_out.x} ${B_out.y}` : '',
    'Z',
  ]
    .filter(Boolean)
    .join(' ');

  const leftEdge = `M ${B_out.x} ${B_out.y} L ${L_in.x} ${L_in.y}`;
  const centerTopArc = [
    `M ${L_in.x} ${L_in.y}`,
    rL > 0 ? `Q ${L.x} ${L.y} ${L_out.x} ${L_out.y}` : '',
    `Q ${C.x} ${C.y} ${R_in.x} ${R_in.y}`,
    rR > 0 ? `Q ${R.x} ${R.y} ${R_out.x} ${R_out.y}` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const rightEdge = `M ${R_out.x} ${R_out.y} L ${B_in.x} ${B_in.y}`;

  return {
    fillPath,
    leftEdge,
    centerTopArc,
    rightEdge,
    edges: [leftEdge, centerTopArc, rightEdge],
    bevelPath: centerTopArc,
  };
}

class PizzaShape extends CurvedShape {
  static shapeName = 'pizza';

  constructor(options = {}) {
    super(options);
    this._state.shape.arcDepth = 0.18;
    this._state.shape.cornerRadius = 10;
  }

  getSegmentCount() {
    return 3;
  }

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.14),
      right: Math.round(w * 0.16),
      bottom: Math.round(h * 0.24),
      left: Math.round(w * 0.16),
    };
  }

  processShape(incoming) {
    super.processShape(incoming);
    if (!incoming || typeof incoming !== 'object') return;
    if (incoming.arcDepth !== undefined) {
      const d = Number(incoming.arcDepth);
      this._state.shape.arcDepth = Number.isFinite(d) ? Math.max(0, Math.min(d, 0.42)) : 0.18;
    }
  }

  buildGeometry(w, h, shapeConfig = {}) {
    const cr = shapeConfig.cornerRadius ?? this._state.shape.cornerRadius;
    const arcDepth = shapeConfig.arcDepth ?? this._state.shape.arcDepth;
    return buildPizzaGeometry(w, h, cr, arcDepth);
  }
}

export {
  CurvedShape,
  CircleShape,
  OvalShape,
  PillShape,
  PizzaShape,
  buildPizzaGeometry,
};
