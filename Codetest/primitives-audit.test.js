// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { UI, StrokeRegistry, Identifiers } from '../UI.js';
import { buildPizzaGeometry, PizzaShape } from '../Components/Shapes/CurvedShape.js';
import { TriangleShape, StarShape } from '../Components/Shapes/PolygonShape.js';
import { TEXT_ATTRIBUTE_SCHEMA } from '../Components/Text/TextGateway.js';

function parseEndpoints(pathStr) {
  const nums = (pathStr.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  if (nums.length < 4) return null;
  return {
    start: { x: nums[0], y: nums[1] },
    end: { x: nums[nums.length - 2], y: nums[nums.length - 1] },
  };
}

function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

describe('Core Primitives Audit Regressions (M2-A & M2-B)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  afterEach(() => {
    vi.useRealTimers();
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  describe('Shapes & ShapeHost (M2-A)', () => {
    it('closes PizzaShape bottom tip curve continuously when cornerRadius > 0', () => {
      const geom = buildPizzaGeometry(140, 140, 10);
      expect(geom.edges).toHaveLength(3);

      const leftEp = parseEndpoints(geom.leftEdge);
      const topEp = parseEndpoints(geom.centerTopArc);
      const rightEp = parseEndpoints(geom.rightEdge);
      expect(leftEp).not.toBeNull();
      expect(topEp).not.toBeNull();
      expect(rightEp).not.toBeNull();

      // rightEdge ends at B_mid and leftEdge starts at B_mid with zero gap
      expect(rightEp.end.x).toBeCloseTo(leftEp.start.x, 4);
      expect(rightEp.end.y).toBeCloseTo(leftEp.start.y, 4);
      expect(leftEp.end.x).toBeCloseTo(topEp.start.x, 4);
      expect(leftEp.end.y).toBeCloseTo(topEp.start.y, 4);
      expect(topEp.end.x).toBeCloseTo(rightEp.start.x, 4);
      expect(topEp.end.y).toBeCloseTo(rightEp.start.y, 4);

      const btn = UI.createButton('pizza', {
        content: 'Slice',
        dimensions: { width: 140, height: 140 },
        shape: { cornerRadius: 10 },
      });
      const edges = btn.querySelectorAll('.fw-shape__edge');
      expect(edges).toHaveLength(3);
      const e0 = parseEndpoints(edges[0].getAttribute('d'));
      const e2 = parseEndpoints(edges[2].getAttribute('d'));
      expect(e2.end.x).toBeCloseTo(e0.start.x, 4);
      expect(e2.end.y).toBeCloseTo(e0.start.y, 4);
    });

    it('keeps Triangle, Pizza, and Star getSafePadding inside geometry and converges auto sizing', () => {
      const sizes = [
        [140, 140],
        [220, 90],
      ];

      for (const [w, h] of sizes) {
        const tri = new TriangleShape();
        const triPad = tri.getSafePadding(w, h);
        const triVerts = tri._getVertices(w, h);
        const triBox = [
          { x: triPad.left, y: triPad.top },
          { x: w - triPad.right, y: triPad.top },
          { x: w - triPad.right, y: h - triPad.bottom },
          { x: triPad.left, y: h - triPad.bottom },
        ];
        expect(triPad.left + triPad.right).toBeLessThan(w);
        expect(triPad.top + triPad.bottom).toBeLessThan(h);
        for (const corner of triBox) {
          expect(pointInPolygon(corner, triVerts)).toBe(true);
        }

        const pizza = new PizzaShape();
        const pizzaPad = pizza.getSafePadding(w, h);
        const depth = 0.18;
        const topY = h * depth;
        const pizzaTri = [
          { x: 0, y: topY },
          { x: w, y: topY },
          { x: w / 2, y: h },
        ];
        expect(pizzaPad.left + pizzaPad.right).toBeLessThan(w);
        expect(pizzaPad.top + pizzaPad.bottom).toBeLessThan(h);
        // Bottom corners of safe box must remain inside the tapered slice sides
        expect(pointInPolygon({ x: pizzaPad.left, y: h - pizzaPad.bottom }, pizzaTri)).toBe(true);
        expect(pointInPolygon({ x: w - pizzaPad.right, y: h - pizzaPad.bottom }, pizzaTri)).toBe(
          true
        );

        const star = new StarShape();
        const starSize = Math.max(w, h);
        const starPad = star.getSafePadding(starSize, starSize);
        const starVerts = star._getVertices(starSize, starSize);
        const cx = starSize / 2;
        const cy = starSize / 2;
        expect(starPad.top).toBeGreaterThanOrEqual(Math.round(starSize * 0.34));
        expect(starPad.bottom).toBeGreaterThanOrEqual(Math.round(starSize * 0.33));
        expect(starPad.left).toBeGreaterThanOrEqual(Math.round(starSize * 0.26));
        expect(starPad.right).toBeGreaterThanOrEqual(Math.round(starSize * 0.26));
        expect(starPad.left + starPad.right).toBeLessThan(starSize);
        expect(starPad.top + starPad.bottom).toBeLessThan(starSize);
        const starProbes = [
          { x: starPad.left, y: starPad.top },
          { x: starSize - starPad.right, y: starPad.top },
          { x: cx, y: starPad.top },
          { x: cx, y: starSize - starPad.bottom },
          { x: starPad.left, y: cy },
          { x: starSize - starPad.right, y: cy },
        ];
        for (const pt of starProbes) {
          expect(pointInPolygon(pt, starVerts)).toBe(true);
        }
      }

      for (const shapeName of ['triangle', 'pizza', 'star']) {
        const btn = UI.createButton(shapeName, {
          content: 'Go',
          dimensions: { width: 'auto', height: 'auto' },
        });
        const w = parseFloat(btn.style.width);
        const h = parseFloat(btn.style.height);
        expect(Number.isFinite(w)).toBe(true);
        expect(Number.isFinite(h)).toBe(true);
        expect(w).toBeGreaterThanOrEqual(44);
        expect(h).toBeGreaterThanOrEqual(44);
        if (shapeName === 'star') {
          expect(w).toBe(h);
        }
        const wrap = btn.querySelector('.fw-btn__content');
        const padX = parseFloat(wrap.style.paddingLeft) + parseFloat(wrap.style.paddingRight);
        const padY = parseFloat(wrap.style.paddingTop) + parseFloat(wrap.style.paddingBottom);
        expect(padX).toBeLessThan(w);
        expect(padY).toBeLessThan(h);
      }
    });

    it('defaults ThreeDSquareShape fill.bevel to true and renders .fw-shape__bevel with contrasting stroke', () => {
      const darkCard = UI.createCard('3dsquare', {
        content: '3D Dark',
        dimensions: { width: 160, height: 100 },
      });
      const darkBevel = darkCard.querySelector('.fw-shape__bevel');
      expect(darkBevel).not.toBeNull();
      expect(darkBevel.style.display).not.toBe('none');
      expect(darkBevel.getAttribute('d')).toBeTruthy();
      expect(darkBevel.getAttribute('stroke')).toBe('rgba(255, 255, 255, 0.55)');

      const lightCard = UI.createCard('3dsquare', {
        content: '3D Light',
        dimensions: { width: 160, height: 100 },
        fill: '#ffffff',
      });
      const lightBevel = lightCard.querySelector('.fw-shape__bevel');
      expect(lightBevel.style.display).not.toBe('none');
      expect(lightBevel.getAttribute('stroke')).toBe('rgba(15, 23, 42, 0.42)');

      const noBevelCard = UI.createCard('3dsquare', {
        content: 'Flat',
        dimensions: { width: 160, height: 100 },
        fill: { color: '#2563eb', bevel: false },
      });
      expect(noBevelCard.querySelector('.fw-shape__bevel').style.display).toBe('none');
    });

    it('uses translucent rgba fill for glass: true when fill.color is omitted', () => {
      const defaultGlass = UI.createCard('rectangle', {
        content: 'Glass',
        dimensions: { width: 160, height: 90 },
        fill: { glass: true },
      });
      const fillEl = defaultGlass.querySelector('.fw-shape__fill');
      const glassEl = defaultGlass.querySelector('.fw-shape__glass');
      expect(fillEl).not.toBeNull();
      expect(fillEl.getAttribute('fill')).toMatch(/^rgba\(/);
      expect(fillEl.getAttribute('fill')).not.toBe('#2563eb');
      expect(glassEl.hidden).toBe(false);

      const customGlass = UI.createCard('rectangle', {
        content: 'Custom Glass',
        dimensions: { width: 160, height: 90 },
        fill: { glass: true, color: 'rgba(56, 189, 248, 0.25)' },
      });
      expect(customGlass.querySelector('.fw-shape__fill').getAttribute('fill')).toBe(
        'rgba(56, 189, 248, 0.25)'
      );
    });

    it('applies contrasting host text color on opaque fills while preserving explicit typography/css color', () => {
      const blueBtn = UI.createButton('rectangle', {
        content: 'Blue',
        fill: '#2563eb',
      });
      expect(blueBtn.style.color).toBe('rgb(255, 255, 255)');

      const darkBtn = UI.createButton('triangle', {
        content: 'Dark',
        fill: '#0f172a',
      });
      expect(darkBtn.style.color).toBe('rgb(255, 255, 255)');

      const lightCard = UI.createCard('rectangle', {
        content: 'Light',
        fill: '#f8fafc',
      });
      expect(lightCard.style.color).toBe('rgb(15, 23, 42)');

      const explicitTypoBtn = UI.createButton('rectangle', {
        content: 'Explicit',
        fill: '#0f172a',
        typography: { color: '#fde047' },
      });
      expect(explicitTypoBtn.style.color).toBe('rgb(253, 224, 71)');

      const explicitCssBtn = UI.createButton('rectangle', {
        content: 'Explicit CSS',
        fill: '#2563eb',
        css: { color: '#38bdf8' },
      });
      expect(explicitCssBtn.style.color).toBe('rgb(56, 189, 248)');
    });

    it('updates omitted stroke colors reactively when data-theme changes on documentElement', async () => {
      document.documentElement.setAttribute('data-theme', 'light');
      const triRef = UI.createButton('triangle', {
        content: 'Theme',
        dimensions: { width: 140, height: 110 },
        stroke: { widths: 2 },
        reference: false,
      });
      const rectRef = UI.createButton('rectangle', {
        content: 'CSS Theme',
        dimensions: { width: 140, height: 56 },
        stroke: { widths: 2 },
        reference: false,
      });

      const triEdges = () => Array.from(triRef.getElement().querySelectorAll('.fw-shape__edge'));
      expect(triEdges().every((e) => e.getAttribute('stroke') === '#111111')).toBe(true);
      expect(rectRef.getElement().style.borderColor).toBe('rgb(17, 17, 17)');

      document.documentElement.setAttribute('data-theme', 'dark');
      await new Promise((r) => setTimeout(r, 0));

      expect(triEdges().every((e) => e.getAttribute('stroke') === '#ffffff')).toBe(true);
      expect(rectRef.getElement().style.borderColor).toBe('rgb(255, 255, 255)');

      document.documentElement.setAttribute('data-theme', 'light');
      await new Promise((r) => setTimeout(r, 0));

      expect(triEdges().every((e) => e.getAttribute('stroke') === '#111111')).toBe(true);
      expect(rectRef.getElement().style.borderColor).toBe('rgb(17, 17, 17)');

      triRef.destroy();
      rectRef.destroy();
    });
  });

  describe('Strokes (M2-A)', () => {
    it('registers DoubleStroke, renders parallel outer/inner paths across shapes, keeps halfbox open, and rejects unknown strokes', () => {
      expect(StrokeRegistry.has('double')).toBe(true);
      expect(UI.getStrokes()).toContain('double');
      const doubleStroke = UI.createStroke('double', { colors: '#38bdf8', widths: 3 });
      expect(doubleStroke.isSvgRequired()).toBe(true);

      for (const shapeName of ['rectangle', 'circle', 'triangle', 'pizza']) {
        const el = UI.createButton(shapeName, {
          content: shapeName,
          dimensions: { width: 140, height: 100 },
          stroke: { type: 'double', colors: '#38bdf8', widths: 3 },
        });
        expect(el.classList.contains('fw-shape--svg')).toBe(true);
        const paths = el.querySelectorAll('.fw-shape__stroke-edge--0 path');
        expect(paths).toHaveLength(2);
        expect(paths[0].getAttribute('d')).not.toBe(paths[1].getAttribute('d'));
      }

      const halfbox = UI.createCard('halfbox', {
        content: 'Open Top',
        dimensions: { width: 160, height: 100 },
        stroke: { type: 'double', colors: '#38bdf8', widths: 3 },
      });
      const halfPaths = halfbox.querySelectorAll('.fw-shape__stroke-edge--0 path');
      expect(halfPaths).toHaveLength(2);
      for (const p of halfPaths) {
        const d = p.getAttribute('d');
        expect(d).not.toContain('Z');
        const ep = parseEndpoints(d);
        // Open U-bracket: starts near top-left (x ~ 0, y ~ 0) and ends near top-right (x ~ 160, y ~ 0)
        expect(ep.start.x).toBeLessThan(10);
        expect(ep.end.x).toBeGreaterThan(150);
      }

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createButton('rectangle', { stroke: { type: 'notastroke' } })).toBeNull();
      expect(errSpy).toHaveBeenCalled();
      errSpy.mockRestore();
    });

    it('renders gradient stroke without fill.stops using userSpaceOnUse on axis-aligned rectangle edges', () => {
      const btn = UI.createButton('rectangle', {
        content: 'Grad',
        dimensions: { width: 180, height: 60 },
        fill: '#0f172a',
        stroke: { colors: 'gradient', widths: 3 },
      });

      const strokeGrad = btn.querySelector('defs linearGradient[id*="-sgrad-"]');
      expect(strokeGrad).not.toBeNull();
      expect(strokeGrad.getAttribute('gradientUnits')).toBe('userSpaceOnUse');
      expect(strokeGrad.querySelectorAll('stop')).toHaveLength(3);

      const x1 = Number(strokeGrad.getAttribute('x1'));
      const y1 = Number(strokeGrad.getAttribute('y1'));
      const x2 = Number(strokeGrad.getAttribute('x2'));
      const y2 = Number(strokeGrad.getAttribute('y2'));
      expect(Math.hypot(x2 - x1, y2 - y1)).toBeGreaterThan(0);

      const edges = btn.querySelectorAll('.fw-shape__edge');
      expect(edges).toHaveLength(4);
      const gradRef = `url(#${strokeGrad.getAttribute('id')})`;
      for (const edge of edges) {
        expect(edge.getAttribute('stroke')).toBe(gradRef);
      }
    });

    it('defaults marchingAnts: true dashArray to "6 4" and adds .fw-shape--marching-ants', () => {
      const btn = UI.createButton('rectangle', {
        content: 'Ants',
        dimensions: { width: 160, height: 56 },
        stroke: { marchingAnts: true, colors: '#38bdf8', widths: 2 },
      });
      expect(btn.classList.contains('fw-shape--marching-ants')).toBe(true);
      const edges = btn.querySelectorAll('.fw-shape__edge');
      expect(edges.length).toBeGreaterThan(0);
      for (const edge of edges) {
        expect(edge.getAttribute('stroke-dasharray')).toBe('6 4');
      }
    });
  });

  describe('Text & BaseComponent (M2-B)', () => {
    it('scales fitToContainer Text inside 120x40 after mount, respects minFontSize: 10, and refreshes on setTypography', async () => {
      const ref = UI.createText('default', {
        content: 'Extremely Long Headline That Overflows',
        dimensions: { width: 120, height: 40 },
        typography: { fontSize: '24px' },
        minFontSize: 10,
        reference: false,
      });
      const el = ref.getElement();
      expect(el.isConnected).toBe(true);

      Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => 120 });
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 40 });
      Object.defineProperty(el, 'scrollWidth', {
        configurable: true,
        get() {
          const fs = parseFloat(el.style.fontSize) || 24;
          return fs > 13 ? 210 : 108;
        },
      });
      Object.defineProperty(el, 'scrollHeight', {
        configurable: true,
        get() {
          const fs = parseFloat(el.style.fontSize) || 24;
          return fs > 13 ? 52 : 28;
        },
      });

      // Wait for scheduled mount-time rAF fit pass
      await new Promise((r) => setTimeout(r, 30));
      const initialFit = parseFloat(el.style.fontSize);
      expect(initialFit).toBeGreaterThanOrEqual(10);
      expect(initialFit).toBeLessThanOrEqual(13.5);
      expect(el.dataset.fwFitFont).toBe('1');

      // setTypography({ fontSize }) refreshes fwBaseFont and re-runs fit
      ref.setTypography({ fontSize: '30px' });
      expect(el.dataset.fwBaseFont).toBe('30px');
      const refit = parseFloat(el.style.fontSize);
      expect(refit).toBeGreaterThanOrEqual(10);
      expect(refit).toBeLessThanOrEqual(13.5);

      // Floor at minFontSize: 10 even when still overflowing
      Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => 300 });
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => 90 });
      ref.setTypography({ fontSize: '22px' });
      expect(parseFloat(el.style.fontSize)).toBe(10);

      ref.destroy();
    });

    it('measures _rawText in TypewriterText typing mode during fit and uses progressive spans in clip mode', () => {
      vi.useFakeTimers();

      const typingRef = UI.createText('typewriter', {
        content: 'Long Typewriter Headline Text',
        dimensions: { width: 120, height: 40 },
        typography: { fontSize: '24px' },
        minFontSize: 10,
        behaviour: { mode: 'typing', speed: 40, reducedMotion: false },
        reference: false,
      });
      const typingEl = typingRef.getElement();
      expect(typingEl.textContent).toBe('');

      let sawFullTextDuringMeasure = false;
      Object.defineProperty(typingEl, 'scrollWidth', {
        configurable: true,
        get() {
          if (typingEl.textContent === 'Long Typewriter Headline Text') {
            sawFullTextDuringMeasure = true;
            const fs = parseFloat(typingEl.style.fontSize) || 24;
            return fs > 12 ? 220 : 100;
          }
          return 0;
        },
      });
      Object.defineProperty(typingEl, 'scrollHeight', {
        configurable: true,
        get() {
          if (typingEl.textContent === 'Long Typewriter Headline Text') {
            const fs = parseFloat(typingEl.style.fontSize) || 24;
            return fs > 12 ? 50 : 24;
          }
          return 0;
        },
      });

      // Flush rAF fit pass (at ~16ms) before first 40ms typing tick
      vi.advanceTimersByTime(20);
      expect(sawFullTextDuringMeasure).toBe(true);
      expect(parseFloat(typingEl.style.fontSize)).toBeGreaterThanOrEqual(10);
      expect(parseFloat(typingEl.style.fontSize)).toBeLessThanOrEqual(12.5);
      // Partial text restored after measurement
      expect(typingEl.textContent).toBe('');
      vi.advanceTimersByTime(40);
      expect(typingEl.textContent).toBe('L');
      typingRef.destroy();

      const clipRef = UI.createText('typewriter', {
        content: 'Clipped',
        behaviour: { mode: 'clip', speed: 40, reducedMotion: false },
        reference: false,
      });
      const clipEl = clipRef.getElement();
      const vis = clipEl.querySelector('.fw-text__clip-visible');
      const hid = clipEl.querySelector('.fw-text__clip-hidden');
      expect(vis).not.toBeNull();
      expect(hid).not.toBeNull();
      expect(vis.textContent).toBe('');
      expect(hid.textContent).toBe('Clipped');

      vi.advanceTimersByTime(120);
      expect(vis.textContent).toBe('Cli');
      expect(hid.textContent).toBe('pped');
      clipRef.destroy();
    });

    it('validates universal BaseComponent attributes in TEXT_ATTRIBUTE_SCHEMA and rejects invalid types', () => {
      for (const key of [
        'href',
        'target',
        'rel',
        'link',
        'linkTarget',
        'download',
        'htmlAttributes',
        'attrs',
        'element',
      ]) {
        expect(TEXT_ATTRIBUTE_SCHEMA).toHaveProperty(key);
      }

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createText('default', { content: 'Bad', href: 123 })).toBeNull();
      expect(UI.createText('default', { content: 'Bad', htmlAttributes: 'bad' })).toBeNull();
      expect(errSpy).toHaveBeenCalledTimes(2);
      errSpy.mockRestore();
    });

    it('disambiguates named frame target from DOM adoption selector when href is present', () => {
      const el = UI.createText('default', {
        content: 'Link',
        href: '#docs',
        target: 'docsFrame',
      });
      expect(el).toBeInstanceOf(HTMLElement);
      expect(el.getAttribute('data-href')).toBe('#docs');
      expect(el.getAttribute('data-target')).toBe('docsFrame');
    });

    it('selectively cleans up link-applied attributes on setHref("") while preserving user htmlAttributes and css', () => {
      const defaultRef = UI.createText('default', {
        content: 'Clean',
        href: '/go',
        reference: false,
      });
      const defEl = defaultRef.getElement();
      expect(defEl.getAttribute('role')).toBe('link');
      expect(defEl.getAttribute('tabindex')).toBe('0');
      expect(defEl.style.cursor).toBe('pointer');

      defaultRef.setHref('');
      expect(defEl.hasAttribute('data-href')).toBe(false);
      expect(defEl.classList.contains('fw-has-link')).toBe(false);
      expect(defEl.hasAttribute('role')).toBe(false);
      expect(defEl.hasAttribute('tabindex')).toBe(false);
      expect(defEl.style.cursor).toBe('');

      const userRef = UI.createText('default', {
        content: 'Preserve',
        href: '/go',
        htmlAttributes: { role: 'button', tabindex: '3' },
        css: { cursor: 'grab' },
        reference: false,
      });
      const userEl = userRef.getElement();
      expect(userEl.getAttribute('role')).toBe('button');
      expect(userEl.getAttribute('tabindex')).toBe('3');
      expect(userEl.style.cursor).toBe('grab');

      userRef.setHref('');
      expect(userEl.hasAttribute('data-href')).toBe(false);
      expect(userEl.getAttribute('role')).toBe('button');
      expect(userEl.getAttribute('tabindex')).toBe('3');
      expect(userEl.style.cursor).toBe('grab');
    });

    it('adopts an existing DOM element in place, preserving id, name, className, and textContent when omitted', () => {
      const host = document.createElement('section');
      const existing = document.createElement('p');
      existing.id = 'adopted-text-id';
      existing.setAttribute('name', 'adopted-text-name');
      existing.className = 'legacy-copy';
      existing.textContent = 'Pre-existing copy';
      host.appendChild(existing);
      document.body.appendChild(host);

      const ref = UI.createText('default', {
        tag: 'p',
        element: '#adopted-text-id',
        reference: false,
      });
      expect(ref).not.toBeNull();
      expect(ref.getElement()).toBe(existing);
      expect(existing.parentElement).toBe(host);
      expect(document.body.children).toHaveLength(1);
      expect(existing.id).toBe('adopted-text-id');
      expect(existing.getAttribute('name')).toBe('adopted-text-name');
      expect(existing.classList.contains('legacy-copy')).toBe(true);
      expect(existing.classList.contains('fw-text')).toBe(true);
      expect(existing.textContent).toBe('Pre-existing copy');
      expect(Identifiers.get('adopted-text-id')).toBeTruthy();

      ref.destroy();
    });

    it('returns null via _initError guard across Text, Button, and Card on invalid adoption selector', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(UI.createText('default', { element: '#nonexistent-adopt-id' })).toBeNull();
      expect(UI.createButton('default', { element: '#nonexistent-adopt-id' })).toBeNull();
      expect(UI.createButton('rectangle', { element: '#nonexistent-adopt-id' })).toBeNull();
      expect(UI.createCard('default', { element: '#nonexistent-adopt-id' })).toBeNull();
      expect(UI.createCard('rectangle', { element: '#nonexistent-adopt-id' })).toBeNull();

      expect(UI.createText('default', { target: '#nonexistent-adopt-id' })).toBeNull();
      expect(UI.createButton('rectangle', { target: '#nonexistent-adopt-id' })).toBeNull();
      expect(UI.createCard('rectangle', { target: '#nonexistent-adopt-id' })).toBeNull();

      expect(errSpy).toHaveBeenCalledTimes(8);
      errSpy.mockRestore();
    });
  });
});
