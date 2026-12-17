import { Stroke, createStrokeSvgEl, seededRandom } from './Stroke.js';
import { createPathSampler, pathToPoints } from './PathSampler.js';

function resolveStampPath(shapeName, size, resolveShape) {
  const half = size / 2;
  if (shapeName === 'circle' || !resolveShape) {
    if (shapeName === 'square') {
      return `M ${-half} ${-half} L ${half} ${-half} L ${half} ${half} L ${-half} ${half} Z`;
    }
    return null; // native <circle> fast path
  }
  const ShapeClass = resolveShape(shapeName);
  if (!ShapeClass) return null;
  const tmp = new ShapeClass();
  const geom = tmp.buildGeometry(size, size, { cornerRadius: 0 });
  return geom?.fillPath || null;
}

/**
 * 1. ZigzagStroke ('zigzag') — Crisp geometric zig-zag wave aligned cleanly along the shape.
 */
class ZigzagStroke extends Stroke {
  static strokeName = 'zigzag';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const amp = opts.amplitude ?? Math.max(2.5, ctx.width * 1.35);
    const freq = opts.frequency ?? 10;
    const dir = opts.inverse ? -1 : 1;
    const halfStep = Math.max(3, freq / 2);
    let count = Math.max(2, Math.round(sampler.totalLength / halfStep));
    // Ensure even count on closed loops so start & end meet seamlessly
    if (ctx.closed && count % 2 !== 0) count += 1;
    const step = sampler.totalLength / count;

    const start = sampler.getPointAt(0);
    let d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)}`;
    for (let i = 1; i < count; i++) {
      const p = sampler.getPointAt(i * step);
      const sign = (i % 2 === 1 ? 1 : -1) * dir;
      const px = p.x + p.nx * amp * sign;
      const py = p.y + p.ny * amp * sign;
      d += ` L ${px.toFixed(2)} ${py.toFixed(2)}`;
    }
    if (ctx.closed) {
      d += ' Z';
    } else {
      const end = sampler.getPointAt(sampler.totalLength);
      d += ` L ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    }

    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d,
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(ctx.width),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'miter',
        'vector-effect': 'non-scaling-stroke',
      })
    );
  }
}

/**
 * 2. CirclezigStroke ('circlezig') — Smooth rounded-curve zig-zag wave with `radius` and `inverse`.
 */
class CirclezigStroke extends Stroke {
  static strokeName = 'circlezig';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const amp = opts.amplitude ?? Math.max(2.5, ctx.width * 1.35);
    const freq = opts.frequency ?? 12;
    const dir = opts.inverse ? -1 : 1;
    const halfStep = Math.max(3.5, freq / 2);
    const rawRadius = opts.radius;
    const tension =
      rawRadius !== undefined
        ? rawRadius > 1
          ? Math.min(1.1, Math.max(0.1, rawRadius / halfStep))
          : Math.min(1.1, Math.max(0.1, rawRadius))
        : 0.55;

    let count = Math.max(2, Math.round(sampler.totalLength / halfStep));
    if (ctx.closed && count % 2 !== 0) count += 1;
    const step = sampler.totalLength / count;

    const pts = [];
    for (let i = 0; i <= count; i++) {
      const p = sampler.getPointAt(i * step);
      const isEndpoint = !ctx.closed && (i === 0 || i === count);
      const sign = isEndpoint ? 0 : (i % 2 === 1 ? 1 : -1) * dir;
      pts.push({
        x: p.x + p.nx * amp * sign,
        y: p.y + p.ny * amp * sign,
        tx: p.tx,
        ty: p.ty,
      });
    }

    let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    const handleLen = step * tension;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const c1x = a.x + a.tx * handleLen;
      const c1y = a.y + a.ty * handleLen;
      const c2x = b.x - b.tx * handleLen;
      const c2y = b.y - b.ty * handleLen;
      d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
    }
    if (ctx.closed) d += ' Z';

    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d,
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(ctx.width),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      })
    );
  }
}

/**
 * 3. ShapeStroke ('shape') — Evenly stamps predefined regular shapes around the contour.
 */
class ShapeStroke extends Stroke {
  static strokeName = 'shape';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const shapeName = opts.shape || 'circle';
    const size = Math.max(4, Number(opts.size) || Math.max(5, ctx.width * 2.2));
    const gap = opts.gap !== undefined ? opts.gap : Math.max(1.5, size * 0.15);
    const step = size + gap;
    const count = Math.max(1, Math.round(sampler.totalLength / step));
    const actualStep = sampler.totalLength / count;
    const customPath = resolveStampPath(shapeName, size, ctx.resolveShape);
    const limit = ctx.closed ? count - 1 : count;

    for (let i = 0; i <= limit; i++) {
      const p = sampler.getPointAt(Math.min(sampler.totalLength, i * actualStep));
      if (customPath) {
        groupEl.appendChild(
          createStrokeSvgEl('path', {
            d: customPath,
            fill: ctx.color,
            stroke: 'none',
            transform: `translate(${p.x.toFixed(2)}, ${p.y.toFixed(2)}) rotate(${p.angleDeg.toFixed(1)}) translate(${(-size / 2).toFixed(2)}, ${(-size / 2).toFixed(2)})`,
          })
        );
      } else {
        groupEl.appendChild(
          createStrokeSvgEl('circle', {
            cx: p.x.toFixed(2),
            cy: p.y.toFixed(2),
            r: (size / 2).toFixed(2),
            fill: ctx.color,
          })
        );
      }
    }
  }
}

/**
 * 4. BrushStroke ('brush') — Dense continuous paint brush band with fine bristled edges.
 */
class BrushStroke extends Stroke {
  static strokeName = 'brush';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const rng = seededRandom((opts.seed || 17) + (ctx.edgeIndex || 0) * 31);
    const baseHalf = Math.max(1.2, ctx.width * 0.75);
    const bristle = opts.amplitude ?? baseHalf * 0.45;
    const step = Math.max(2, 3 / (opts.density || 1));
    const count = Math.max(8, Math.ceil(sampler.totalLength / step));

    // Solid cohesive core so the shape outline is always clear
    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d: ctx.d,
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(Math.max(1.5, ctx.width * 1.15)),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      })
    );

    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i <= count; i++) {
      const p = sampler.getPointAt((i / count) * sampler.totalLength);
      const wL = baseHalf + (rng() - 0.3) * bristle;
      const wR = baseHalf + (rng() - 0.3) * bristle;
      leftPts.push({ x: p.x + p.nx * wL, y: p.y + p.ny * wL });
      rightPts.push({ x: p.x - p.nx * wR, y: p.y - p.ny * wR });
    }

    let d = `M ${leftPts[0].x.toFixed(2)} ${leftPts[0].y.toFixed(2)}`;
    for (let i = 1; i < leftPts.length; i++) {
      d += ` L ${leftPts[i].x.toFixed(2)} ${leftPts[i].y.toFixed(2)}`;
    }
    for (let i = rightPts.length - 1; i >= 0; i--) {
      d += ` L ${rightPts[i].x.toFixed(2)} ${rightPts[i].y.toFixed(2)}`;
    }
    d += ' Z';

    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d,
        fill: ctx.color,
        'fill-opacity': '0.85',
        stroke: 'none',
      })
    );
  }
}

/**
 * 5. SpaghettiStroke ('spaghetti') — Tight parallel multi-strand organic lines following the shape.
 */
class SpaghettiStroke extends Stroke {
  static strokeName = 'spaghetti';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const strands = opts.strands ?? 3;
    const amp = opts.amplitude ?? Math.max(1.5, ctx.width * 0.75);
    const freq = opts.frequency ?? 28;
    const step = 3;
    const count = Math.max(8, Math.ceil(sampler.totalLength / step));
    const strandWidth = Math.max(0.75, ctx.width * 0.42);
    const cycles = Math.max(1, Math.round(sampler.totalLength / freq));

    for (let s = 0; s < strands; s++) {
      const baseOffset = (s - (strands - 1) / 2) * (amp * 0.95);
      const phase = (s * Math.PI * 2) / Math.max(1, strands);
      let d = '';
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const p = sampler.getPointAt(t * sampler.totalLength);
        const wave = Math.sin(t * cycles * Math.PI * 2 + phase) * (amp * 0.35);
        const offset = baseOffset + wave;
        const px = p.x + p.nx * offset;
        const py = p.y + p.ny * offset;
        d += i === 0 ? `M ${px.toFixed(2)} ${py.toFixed(2)}` : ` L ${px.toFixed(2)} ${py.toFixed(2)}`;
      }
      if (ctx.closed) d += ' Z';
      groupEl.appendChild(
        createStrokeSvgEl('path', {
          d,
          fill: 'none',
          stroke: ctx.color,
          'stroke-width': String(strandWidth),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'vector-effect': 'non-scaling-stroke',
        })
      );
    }
  }
}

/**
 * 6. VapourStroke ('vapour') — Dense fine-mist stipple spray hugging the shape contour.
 */
class VapourStroke extends Stroke {
  static strokeName = 'vapour';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const rng = seededRandom((opts.seed || 43) + (ctx.edgeIndex || 0) * 53);
    const spread = opts.amplitude ?? Math.max(2.5, ctx.width * 1.25);
    const density = opts.density ?? 1;

    // Soft mist core so the shape boundary reads clearly
    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d: ctx.d,
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(Math.max(1.5, ctx.width * 1.1)),
        'stroke-opacity': '0.28',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      })
    );

    const dotCount = Math.max(32, Math.min(480, Math.round((sampler.totalLength / 1.2) * density)));
    for (let i = 0; i < dotCount; i++) {
      const dist = (i / dotCount) * sampler.totalLength + (rng() - 0.5) * 2;
      const p = sampler.getPointAt(Math.max(0, Math.min(sampler.totalLength, dist)));
      const gauss = (rng() + rng() - 1) * spread;
      const r = Math.max(0.4, (0.45 + rng() * 0.55) * Math.min(1.5, Math.max(0.7, ctx.width * 0.32)));
      const opacity = Math.max(0.25, 0.95 - Math.abs(gauss) / (spread * 1.1));
      groupEl.appendChild(
        createStrokeSvgEl('circle', {
          cx: (p.x + p.nx * gauss).toFixed(2),
          cy: (p.y + p.ny * gauss).toFixed(2),
          r: r.toFixed(2),
          fill: ctx.color,
          'fill-opacity': opacity.toFixed(2),
        })
      );
    }
  }
}

/**
 * 7. OilStroke ('oil') — Thick, smooth impasto oil-paint band with feathered edges.
 */
class OilStroke extends Stroke {
  static strokeName = 'oil';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const rng = seededRandom((opts.seed || 89) + (ctx.edgeIndex || 0) * 67);
    const coreWidth = Math.max(2, ctx.width * 1.2);
    const spread = opts.amplitude ?? Math.max(1.5, ctx.width * 0.75);
    const density = opts.density ?? 1;

    // Outer feathered paint halo
    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d: ctx.d,
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(coreWidth * 1.85),
        'stroke-opacity': '0.22',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      })
    );
    // Mid paint body
    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d: ctx.d,
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(coreWidth * 1.35),
        'stroke-opacity': '0.52',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      })
    );
    // Dense impasto core
    groupEl.appendChild(
      createStrokeSvgEl('path', {
        d: ctx.d,
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(coreWidth),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      })
    );

    // Fine micro-texture dabs along the feathered edge
    const dabCount = Math.max(24, Math.min(240, Math.round((sampler.totalLength / 2.2) * density)));
    for (let i = 0; i < dabCount; i++) {
      const p = sampler.getPointAt((i / dabCount) * sampler.totalLength);
      const offset = (rng() - 0.5) * spread * 2;
      const r = Math.max(0.5, coreWidth * (0.22 + rng() * 0.2));
      groupEl.appendChild(
        createStrokeSvgEl('circle', {
          cx: (p.x + p.nx * offset).toFixed(2),
          cy: (p.y + p.ny * offset).toFixed(2),
          r: r.toFixed(2),
          fill: ctx.color,
          'fill-opacity': '0.45',
        })
      );
    }
  }
}

/**
 * 8. GapfillStroke ('gapfill') — Evenly-spaced soft-edged shapes with deliberate gaps.
 */
class GapfillStroke extends Stroke {
  static strokeName = 'gapfill';

  renderEdge(groupEl, ctx) {
    const sampler = createPathSampler(ctx.d);
    if (sampler.totalLength <= 0) return;

    const opts = this._options;
    const shapeName = opts.shape || 'circle';
    const size = Math.max(4, Number(opts.size) || Math.max(5, ctx.width * 2));
    const gap = opts.gap !== undefined ? opts.gap : Math.max(5, size * 0.9);
    const step = size + gap;
    const count = Math.max(1, Math.round(sampler.totalLength / step));
    const actualStep = sampler.totalLength / count;
    const customPath = resolveStampPath(shapeName, size, ctx.resolveShape);
    const limit = ctx.closed ? count - 1 : count;

    for (let i = 0; i <= limit; i++) {
      const p = sampler.getPointAt(Math.min(sampler.totalLength, i * actualStep));
      if (customPath) {
        // Outer soft halo + inner crisp core
        groupEl.appendChild(
          createStrokeSvgEl('path', {
            d: customPath,
            fill: ctx.color,
            'fill-opacity': '0.35',
            transform: `translate(${p.x.toFixed(2)}, ${p.y.toFixed(2)}) rotate(${p.angleDeg.toFixed(1)}) scale(1.25) translate(${(-size / 2).toFixed(2)}, ${(-size / 2).toFixed(2)})`,
          })
        );
        groupEl.appendChild(
          createStrokeSvgEl('path', {
            d: customPath,
            fill: ctx.color,
            'fill-opacity': '0.92',
            transform: `translate(${p.x.toFixed(2)}, ${p.y.toFixed(2)}) rotate(${p.angleDeg.toFixed(1)}) translate(${(-size / 2).toFixed(2)}, ${(-size / 2).toFixed(2)})`,
          })
        );
      } else {
        // Soft feathered circle (outer halo + core)
        groupEl.appendChild(
          createStrokeSvgEl('circle', {
            cx: p.x.toFixed(2),
            cy: p.y.toFixed(2),
            r: (size * 0.65).toFixed(2),
            fill: ctx.color,
            'fill-opacity': '0.32',
          })
        );
        groupEl.appendChild(
          createStrokeSvgEl('circle', {
            cx: p.x.toFixed(2),
            cy: p.y.toFixed(2),
            r: (size * 0.42).toFixed(2),
            fill: ctx.color,
            'fill-opacity': '0.95',
          })
        );
      }
    }
  }
}

/**
 * 9. DoubleStroke ('double') — Clean parallel outer and inner strokes following any contour.
 */
class DoubleStroke extends Stroke {
  static strokeName = 'double';

  renderEdge(groupEl, ctx) {
    const rawPts = pathToPoints(ctx.d, 16);
    const pts = [];
    for (const p of rawPts) {
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) {
        pts.push(p);
      }
    }
    if (
      ctx.closed &&
      pts.length > 2 &&
      Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y) < 1e-4
    ) {
      pts.pop();
    }
    if (pts.length < 2) {
      super.renderEdge(groupEl, ctx);
      return;
    }

    const n = pts.length;
    const segCount = ctx.closed ? n : n - 1;
    const segNormals = [];
    for (let i = 0; i < segCount; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      segNormals.push({ x: -dy / len, y: dx / len });
    }

    const vertexNormals = pts.map((_, i) => {
      if (!ctx.closed && i === 0) {
        return { ...segNormals[0], scale: 1 };
      }
      if (!ctx.closed && i === n - 1) {
        return { ...segNormals[segCount - 1], scale: 1 };
      }
      const nPrev = segNormals[(i - 1 + segCount) % segCount];
      const nNext = segNormals[i];
      const mx = nPrev.x + nNext.x;
      const my = nPrev.y + nNext.y;
      const mlen = Math.hypot(mx, my);
      if (mlen < 1e-4) {
        return { x: nNext.x, y: nNext.y, scale: 1 };
      }
      const ux = mx / mlen;
      const uy = my / mlen;
      const dot = ux * nNext.x + uy * nNext.y;
      const scale = Math.min(2.2, 1 / Math.max(0.35, dot));
      return { x: ux, y: uy, scale };
    });

    const lineWidth = Math.max(0.85, ctx.width * 0.44);
    const gap = this._options.gap !== undefined ? this._options.gap : Math.max(2, ctx.width * 0.85);
    const offset = (lineWidth + gap) / 2;

    const buildOffsetPath = (sign) => {
      const parts = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const vn = vertexNormals[i];
        const px = p.x + vn.x * vn.scale * offset * sign;
        const py = p.y + vn.y * vn.scale * offset * sign;
        parts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`);
      }
      if (ctx.closed) parts.push('Z');
      return parts.join(' ');
    };

    for (const sign of [1, -1]) {
      const attrs = {
        d: buildOffsetPath(sign),
        fill: 'none',
        stroke: ctx.color,
        'stroke-width': String(Number(lineWidth.toFixed(2))),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      };
      if (ctx.dashArray) attrs['stroke-dasharray'] = ctx.dashArray;
      if (ctx.dashOffset) attrs['stroke-dashoffset'] = String(ctx.dashOffset);
      groupEl.appendChild(createStrokeSvgEl('path', attrs));
    }
  }
}

export {
  ZigzagStroke,
  CirclezigStroke,
  ShapeStroke,
  BrushStroke,
  SpaghettiStroke,
  VapourStroke,
  OilStroke,
  GapfillStroke,
  DoubleStroke,
};
