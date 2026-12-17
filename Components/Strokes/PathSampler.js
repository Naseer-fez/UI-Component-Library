/**
 * Lightweight pure-JS SVG path sampler supporting M, L, H, V, C, Q, A, Z.
 * Works identically in browsers and jsdom without requiring DOM geometry APIs.
 */

function tokenizePath(d) {
  if (typeof d !== 'string' || !d.trim()) return [];
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
  return tokens || [];
}

function evalCubic(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

function evalQuad(p0, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

/**
 * Converts SVG elliptical arc (endpoint parameterization) into polyline points.
 */
function sampleArc(p0, rx, ry, xAxisRotDeg, largeArc, sweep, p1, steps = 16) {
  if (p0.x === p1.x && p0.y === p1.y) return [];
  if (rx === 0 || ry === 0) return [p1];

  const phi = (xAxisRotDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx2 = (p0.x - p1.x) / 2;
  const dy2 = (p0.y - p1.y) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  let rxs = Math.abs(rx);
  let rys = Math.abs(ry);
  const lambda = (x1p * x1p) / (rxs * rxs) + (y1p * y1p) / (rys * rys);
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rxs *= s;
    rys *= s;
  }

  const rx2 = rxs * rxs;
  const ry2 = rys * rys;
  const x1p2 = x1p * x1p;
  const y1p2 = y1p * y1p;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
  const den = rx2 * y1p2 + ry2 * x1p2;
  const factor = den === 0 ? 0 : Math.sqrt(num / den) * (largeArc === sweep ? -1 : 1);

  const cxp = (factor * rxs * y1p) / rys;
  const cyp = (-factor * rys * x1p) / rxs;

  const cx = cosPhi * cxp - sinPhi * cyp + (p0.x + p1.x) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (p0.y + p1.y) / 2;

  const vecAngle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const ratio = len === 0 ? 1 : Math.max(-1, Math.min(1, dot / len));
    const ang = Math.acos(ratio);
    return ux * vy - uy * vx < 0 ? -ang : ang;
  };

  const theta1 = vecAngle(1, 0, (x1p - cxp) / rxs, (y1p - cyp) / rys);
  let dTheta = vecAngle(
    (x1p - cxp) / rxs,
    (y1p - cyp) / rys,
    (-x1p - cxp) / rxs,
    (-y1p - cyp) / rys
  );
  if (!sweep && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweep && dTheta < 0) dTheta += 2 * Math.PI;

  const pts = [];
  for (let i = 1; i <= steps; i++) {
    const t = theta1 + (dTheta * i) / steps;
    const x = cx + cosPhi * rxs * Math.cos(t) - sinPhi * rys * Math.sin(t);
    const y = cy + sinPhi * rxs * Math.cos(t) + cosPhi * rys * Math.sin(t);
    pts.push({ x, y });
  }
  return pts;
}

/**
 * Parses an SVG path string into an array of sampled polyline points.
 * @param {string} d
 * @param {number} [curveSteps=14]
 * @returns {Array<{ x: number, y: number }>}
 */
function pathToPoints(d, curveSteps = 14) {
  const tokens = tokenizePath(d);
  if (!tokens.length) return [];

  const points = [];
  let i = 0;
  let cmd = '';
  let cur = { x: 0, y: 0 };
  let start = { x: 0, y: 0 };

  const nextNum = () => Number(tokens[i++]);
  const isCmd = (tok) => /^[a-zA-Z]$/.test(tok);

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
      if (cmd === 'Z' || cmd === 'z') {
        if (cur.x !== start.x || cur.y !== start.y) {
          points.push({ x: start.x, y: start.y });
          cur = { ...start };
        }
        continue;
      }
    }

    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'M') {
      const x = nextNum() + (rel ? cur.x : 0);
      const y = nextNum() + (rel ? cur.y : 0);
      cur = { x, y };
      start = { x, y };
      points.push({ x, y });
      cmd = rel ? 'l' : 'L';
    } else if (upper === 'L') {
      const x = nextNum() + (rel ? cur.x : 0);
      const y = nextNum() + (rel ? cur.y : 0);
      cur = { x, y };
      points.push({ x, y });
    } else if (upper === 'H') {
      const x = nextNum() + (rel ? cur.x : 0);
      cur = { x, y: cur.y };
      points.push({ ...cur });
    } else if (upper === 'V') {
      const y = nextNum() + (rel ? cur.y : 0);
      cur = { x: cur.x, y };
      points.push({ ...cur });
    } else if (upper === 'C') {
      const p1 = { x: nextNum() + (rel ? cur.x : 0), y: nextNum() + (rel ? cur.y : 0) };
      const p2 = { x: nextNum() + (rel ? cur.x : 0), y: nextNum() + (rel ? cur.y : 0) };
      const p3 = { x: nextNum() + (rel ? cur.x : 0), y: nextNum() + (rel ? cur.y : 0) };
      for (let s = 1; s <= curveSteps; s++) {
        points.push(evalCubic(cur, p1, p2, p3, s / curveSteps));
      }
      cur = p3;
    } else if (upper === 'Q') {
      const p1 = { x: nextNum() + (rel ? cur.x : 0), y: nextNum() + (rel ? cur.y : 0) };
      const p2 = { x: nextNum() + (rel ? cur.x : 0), y: nextNum() + (rel ? cur.y : 0) };
      for (let s = 1; s <= curveSteps; s++) {
        points.push(evalQuad(cur, p1, p2, s / curveSteps));
      }
      cur = p2;
    } else if (upper === 'A') {
      const rx = nextNum();
      const ry = nextNum();
      const rot = nextNum();
      const largeArc = nextNum();
      const sweep = nextNum();
      const p1 = { x: nextNum() + (rel ? cur.x : 0), y: nextNum() + (rel ? cur.y : 0) };
      const arcPts = sampleArc(cur, rx, ry, rot, largeArc, sweep, p1, curveSteps);
      points.push(...arcPts);
      cur = p1;
    } else {
      i++;
    }
  }

  return points;
}

/**
 * Creates a distance-parameterized sampler for an SVG path string.
 * @param {string} d
 * @returns {{ totalLength: number, getPointAt(dist: number): { x: number, y: number, tx: number, ty: number, nx: number, ny: number, angleDeg: number } }}
 */
function createPathSampler(d) {
  const pts = pathToPoints(d);
  const segs = [];
  let totalLength = 0;

  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) continue;
    const tx = dx / len;
    const ty = dy / len;
    segs.push({
      ax: a.x,
      ay: a.y,
      dx,
      dy,
      len,
      start: totalLength,
      end: totalLength + len,
      tx,
      ty,
      nx: -ty,
      ny: tx,
    });
    totalLength += len;
  }

  function getPointAt(dist) {
    if (segs.length === 0) {
      const p = pts[0] || { x: 0, y: 0 };
      return { x: p.x, y: p.y, tx: 1, ty: 0, nx: 0, ny: 1, angleDeg: 0 };
    }
    const clamped = Math.max(0, Math.min(totalLength, dist));
    let seg = segs[segs.length - 1];
    for (let i = 0; i < segs.length; i++) {
      if (clamped <= segs[i].end || i === segs.length - 1) {
        seg = segs[i];
        break;
      }
    }
    const t = seg.len > 0 ? (clamped - seg.start) / seg.len : 0;
    return {
      x: seg.ax + seg.dx * t,
      y: seg.ay + seg.dy * t,
      tx: seg.tx,
      ty: seg.ty,
      nx: seg.nx,
      ny: seg.ny,
      angleDeg: (Math.atan2(seg.ty, seg.tx) * 180) / Math.PI,
    };
  }

  return { totalLength, getPointAt };
}

export { pathToPoints, createPathSampler };
