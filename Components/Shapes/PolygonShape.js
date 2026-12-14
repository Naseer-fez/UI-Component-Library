import { Shape } from './Shape.js';

/**
 * Computes a point along segment `from -> to` at distance `dist` (clamped to 45% of segment length).
 * @param {{ x: number, y: number }} from
 * @param {{ x: number, y: number }} to
 * @param {number} dist
 * @returns {{ x: number, y: number }}
 */
function pointAlong(from, to, dist) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const t = Math.min(dist / len, 0.45);
  return { x: from.x + dx * t, y: from.y + dy * t };
}

/**
 * Shared parametric n-gon & rounded-corner polygon builder.
 * Subclasses supply vertex counts, start angles, and optional custom vertex lists.
 */
class PolygonShape extends Shape {
  static shapeName = 'polygon';
  static defaultSides = 4;
  static defaultStartAngle = -90;

  constructor(options = {}) {
    super(options);
    this._state.shape.cornerRadius = 0;
  }

  getSegmentCount() {
    return this.constructor.defaultSides || 4;
  }

  /**
   * Computes polygon vertices inside `(w, h)` from `sides` and `startAngle`.
   * @param {number} w
   * @param {number} h
   * @param {object} [shapeConfig={}]
   * @returns {Array<{ x: number, y: number }>}
   */
  _getVertices(w, h, shapeConfig = {}) {
    const sides = Math.max(3, Math.round(Number(shapeConfig.sides) || this.getSegmentCount()));
    const startDeg =
      shapeConfig.startAngle !== undefined
        ? Number(shapeConfig.startAngle)
        : this.constructor.defaultStartAngle;
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2;
    const ry = h / 2;
    const step = (Math.PI * 2) / sides;
    const baseRad = (startDeg * Math.PI) / 180;

    return Array.from({ length: sides }, (_, i) => {
      const a = baseRad + i * step;
      return {
        x: +(cx + rx * Math.cos(a)).toFixed(2),
        y: +(cy + ry * Math.sin(a)).toFixed(2),
      };
    });
  }

  /**
   * Builds closed `fillPath` and per-edge `edges[]` with clamped per-corner rounding.
   * @param {number} w
   * @param {number} h
   * @param {object} [shapeConfig={}]
   */
  buildGeometry(w, h, shapeConfig = {}) {
    const pts = this._getVertices(w, h, shapeConfig);
    const n = pts.length;
    const rawCr = shapeConfig.cornerRadius ?? this._state.shape.cornerRadius ?? 0;

    const radii = pts.map((pt, i) => {
      const prev = pts[(i - 1 + n) % n];
      const next = pts[(i + 1) % n];
      const lenPrev = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const lenNext = Math.hypot(next.x - pt.x, next.y - pt.y);
      const maxR = Math.min(lenPrev, lenNext) * 0.45;
      const val = Array.isArray(rawCr) ? Number(rawCr[i] ?? rawCr[0] ?? 0) : Number(rawCr);
      return Math.max(0, Math.min(Number.isFinite(val) ? val : 0, maxR));
    });

    if (radii.every((r) => r === 0)) {
      const fillPath =
        pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
      const edges = pts.map((p, i) => {
        const next = pts[(i + 1) % n];
        return `M ${p.x} ${p.y} L ${next.x} ${next.y}`;
      });
      return { fillPath, edges };
    }

    const corners = pts.map((pt, i) => {
      const prev = pts[(i - 1 + n) % n];
      const next = pts[(i + 1) % n];
      const r = radii[i];
      if (r <= 0) return { inPt: pt, vertex: pt, outPt: pt, r: 0 };
      return {
        inPt: pointAlong(pt, prev, r),
        vertex: pt,
        outPt: pointAlong(pt, next, r),
        r,
      };
    });

    const fillParts = [];
    corners.forEach((c, i) => {
      fillParts.push(`${i === 0 ? 'M' : 'L'} ${c.inPt.x} ${c.inPt.y}`);
      if (c.r > 0) {
        fillParts.push(`Q ${c.vertex.x} ${c.vertex.y} ${c.outPt.x} ${c.outPt.y}`);
      }
    });
    fillParts.push('Z');

    const edges = corners.map((c, i) => {
      const next = corners[(i + 1) % n];
      const parts = [`M ${c.inPt.x} ${c.inPt.y}`];
      if (c.r > 0) {
        parts.push(`Q ${c.vertex.x} ${c.vertex.y} ${c.outPt.x} ${c.outPt.y}`);
      }
      parts.push(`L ${next.inPt.x} ${next.inPt.y}`);
      return parts.join(' ');
    });

    return { fillPath: fillParts.join(' '), edges };
  }
}

class TriangleShape extends PolygonShape {
  static shapeName = 'triangle';
  static defaultSides = 3;
  static defaultStartAngle = -90;

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.34),
      right: Math.round(w * 0.22),
      bottom: Math.round(h * 0.14),
      left: Math.round(w * 0.22),
    };
  }
}

class SquareShape extends PolygonShape {
  static shapeName = 'square';
  static defaultSides = 4;
  static defaultStartAngle = -135;

  constructor(options = {}) {
    super(options);
    this._state.shape.cornerRadius = 8;
  }

  getAspectPolicy() {
    return '1:1';
  }

  supportsCssMode() {
    return true;
  }

  _getVertices(w, h) {
    const s = Math.min(w, h);
    const ox = (w - s) / 2;
    const oy = (h - s) / 2;
    return [
      { x: ox, y: oy },
      { x: ox + s, y: oy },
      { x: ox + s, y: oy + s },
      { x: ox, y: oy + s },
    ];
  }

  getSafePadding(w, h) {
    const r = Array.isArray(this._state.shape.cornerRadius)
      ? Math.max(...this._state.shape.cornerRadius, 0)
      : Number(this._state.shape.cornerRadius) || 0;
    const pad = Math.max(10, Math.round(Math.min(w, h) * 0.12 + r * 0.25));
    return { top: pad, right: pad, bottom: pad, left: pad };
  }

  applyCssSurface(hostEl, w, h, eff) {
    super.applyCssSurface(hostEl, w, h, eff);
    const maxR = Math.min(w, h) / 2;
    const cr = eff.shape.cornerRadius ?? 8;
    const cssRadius = Array.isArray(cr)
      ? [0, 1, 2, 3].map((i) => `${Math.max(0, Math.min(Number(cr[i] ?? cr[0] ?? 0), maxR))}px`).join(' ')
      : `${Math.max(0, Math.min(Number(cr) || 0, maxR))}px`;
    this._setHostSurfaceStyle(hostEl, 'borderRadius', cssRadius);
  }
}

class RectangleShape extends PolygonShape {
  static shapeName = 'rectangle';
  static defaultSides = 4;
  static defaultStartAngle = -135;

  constructor(options = {}) {
    super(options);
    this._state.shape.cornerRadius = 10;
  }

  supportsCssMode() {
    return true;
  }

  _getVertices(w, h) {
    return [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];
  }

  getSafePadding(_w, _h) {
    return { top: 10, right: 20, bottom: 10, left: 20 };
  }

  applyCssSurface(hostEl, w, h, eff) {
    super.applyCssSurface(hostEl, w, h, eff);
    const maxR = Math.min(w, h) / 2;
    const cr = eff.shape.cornerRadius ?? 10;
    const cssRadius = Array.isArray(cr)
      ? [0, 1, 2, 3].map((i) => `${Math.max(0, Math.min(Number(cr[i] ?? cr[0] ?? 0), maxR))}px`).join(' ')
      : `${Math.max(0, Math.min(Number(cr) || 0, maxR))}px`;
    this._setHostSurfaceStyle(hostEl, 'borderRadius', cssRadius);
  }
}

class PentagonShape extends PolygonShape {
  static shapeName = 'pentagon';
  static defaultSides = 5;
  static defaultStartAngle = -90;

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.24),
      right: Math.round(w * 0.18),
      bottom: Math.round(h * 0.14),
      left: Math.round(w * 0.18),
    };
  }
}

class HexagonShape extends PolygonShape {
  static shapeName = 'hexagon';
  static defaultSides = 6;
  static defaultStartAngle = 0;

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.14),
      right: Math.round(w * 0.22),
      bottom: Math.round(h * 0.14),
      left: Math.round(w * 0.22),
    };
  }
}

class OctagonShape extends PolygonShape {
  static shapeName = 'octagon';
  static defaultSides = 8;
  static defaultStartAngle = -112.5;

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.14),
      right: Math.round(w * 0.18),
      bottom: Math.round(h * 0.14),
      left: Math.round(w * 0.18),
    };
  }
}

class StarShape extends PolygonShape {
  static shapeName = 'star';
  static defaultSides = 10;
  static defaultStartAngle = -90;

  getSegmentCount() {
    const pts = Math.max(3, Math.round(Number(this._state?.shape?.points) || 5));
    return pts * 2;
  }

  getAspectPolicy() {
    return '1:1';
  }

  processShape(incoming) {
    super.processShape(incoming);
    if (!incoming || typeof incoming !== 'object') return;
    if (incoming.points !== undefined && Number.isFinite(Number(incoming.points))) {
      this._state.shape.points = Math.max(3, Math.round(Number(incoming.points)));
    }
    if (incoming.innerRatio !== undefined && Number.isFinite(Number(incoming.innerRatio))) {
      this._state.shape.innerRatio = Math.max(0.15, Math.min(0.85, Number(incoming.innerRatio)));
    }
  }

  _getVertices(w, h, shapeConfig = {}) {
    const points = Math.max(3, Math.round(Number(shapeConfig.points) || 5));
    const innerRatio = Math.max(
      0.15,
      Math.min(0.85, Number(shapeConfig.innerRatio) || 0.45)
    );
    const total = points * 2;
    const startDeg =
      shapeConfig.startAngle !== undefined
        ? Number(shapeConfig.startAngle)
        : StarShape.defaultStartAngle;
    const cx = w / 2;
    const cy = h / 2;
    const rOuter = Math.min(w, h) / 2;
    const rInner = rOuter * innerRatio;
    const step = (Math.PI * 2) / total;
    const baseRad = (startDeg * Math.PI) / 180;

    return Array.from({ length: total }, (_, i) => {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = baseRad + i * step;
      return {
        x: +(cx + r * Math.cos(a)).toFixed(2),
        y: +(cy + r * Math.sin(a)).toFixed(2),
      };
    });
  }

  getSafePadding(w, h) {
    return {
      top: Math.round(h * 0.28),
      right: Math.round(w * 0.26),
      bottom: Math.round(h * 0.26),
      left: Math.round(w * 0.26),
    };
  }
}

export {
  PolygonShape,
  TriangleShape,
  SquareShape,
  RectangleShape,
  PentagonShape,
  HexagonShape,
  OctagonShape,
  StarShape,
  pointAlong,
};
