// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, Shape, ShapeRegistry, Identifiers } from '../UI.js';
import {
  translateSvgPath,
  normalizeOverlapEntries,
  createOverlapShapeClass,
} from '../Components/Shapes/OverlapShape.js';

const BUILT_IN_SHAPES = [
  'circle',
  'oval',
  'pill',
  'square',
  'rectangle',
  'triangle',
  'pentagon',
  'hexagon',
  'octagon',
  'star',
  'pizza',
  'paper',
  'oil',
  '3dsquare',
  'cloud',
  'halfbox',
];

describe('OverlapShape Comprehensive Regression Suite', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('1. Every built-in shape works in horizontal, vertical, and layered modes', () => {
    it.each(['horizontal', 'vertical', 'layered'])(
      'builds valid non-empty SVG geometry for all 16 built-in shapes in %s mode',
      (direction) => {
        const shapesMap = {};
        for (const s of BUILT_IN_SHAPES) {
          shapesMap[s] = 100 / BUILT_IN_SHAPES.length;
        }
        const name = `reg-all16-${direction}`;
        expect(UI.createOverlapShape(name, shapesMap, { direction, width: 480, height: 120 })).toBe(true);

        const Cls = ShapeRegistry.get(name);
        const instance = new Cls();
        const geom = instance.buildGeometry(480, 120);

        expect(geom.edges).toHaveLength(BUILT_IN_SHAPES.length);
        expect(geom.fillPath).toBeTruthy();
        expect(geom.fillPath).not.toContain('NaN');
        expect(geom.fillPath).not.toContain('undefined');
        for (const edge of geom.edges) {
          expect(edge).toMatch(/^M\s/);
          expect(edge).not.toContain('NaN');
          expect(edge).not.toContain('undefined');
        }
      }
    );

    it('supports custom user-registered Shape subclasses inside an overlap shape', () => {
      class CustomDiamond extends Shape {
        static shapeName = 'reg-diamond';
        buildGeometry(w, h) {
          const d = `M ${w / 2} 0 L ${w} ${h / 2} L ${w / 2} ${h} L 0 ${h / 2} Z`;
          return { fillPath: d, edges: [d] };
        }
      }
      expect(UI.registerShape('reg-diamond', CustomDiamond)).toBe(true);
      expect(UI.createOverlapShape('reg-with-custom', { 'reg-diamond': 40, oval: 60 })).toBe(true);

      const btn = UI.createButton('reg-with-custom', {
        content: 'Custom',
        dimensions: { width: 200, height: 60 },
      });
      expect(btn).not.toBeNull();
      const fillD = btn.querySelector('.fw-shape__fill')?.getAttribute('d') || '';
      expect(fillD).toContain('M');
      expect(fillD).not.toContain('NaN');
    });

    it('respects cornerRadius (scalar and array) when building polygon sub-shapes', () => {
      UI.createOverlapShape('reg-rounded', { square: 35, triangle: 35, hexagon: 30 });
      const Cls = ShapeRegistry.get('reg-rounded');
      const inst = new Cls();

      const gScalar = inst.buildGeometry(300, 100, { cornerRadius: 8 });
      expect(gScalar.fillPath).toContain('Q');
      expect(gScalar.fillPath).not.toContain('NaN');

      const gArray = inst.buildGeometry(300, 100, { cornerRadius: [10, 4, 8] });
      expect(gArray.fillPath).toContain('Q');
      expect(gArray.fillPath).not.toContain('NaN');
    });

    it('guards against self-referencing overlap shape registration', () => {
      expect(UI.createOverlapShape('reg-self-ref', { square: 50, oval: 50 })).toBe(true);
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      // Re-registering with itself as a constituent should fail cleanly instead of risking recursion
      const ok = UI.createOverlapShape('reg-self-ref', { 'reg-self-ref': 50, square: 50 });
      expect(ok).toBe(false);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('2. All BaseComponent features on overlap-shaped components', () => {
    it('supports identifiers, css, className, ariaLabel, htmlAttributes, and live updates', () => {
      UI.createOverlapShape('reg-base', { square: 25, oval: 50, triangle: 25 });

      const ref = UI.createButton('reg-base', {
        content: 'Base Check',
        identifiers: { id: 'overlap-btn-1', name: 'overlapAction', className: 'id-cls' },
        className: 'user-cls',
        ariaLabel: 'Overlap Action Button',
        css: { opacity: '0.95', letterSpacing: '0.05em' },
        htmlAttributes: { title: 'Tooltip text', 'data-testid': 'ov-btn', 'aria-expanded': 'false' },
        dimensions: { width: 220, height: 64 },
        reference: false,
      });

      expect(ref).not.toBeNull();
      const el = ref.getElement();

      // Identifiers
      expect(el.id).toBe('overlap-btn-1');
      expect(el.getAttribute('name')).toBe('overlapAction');
      expect(ref.getIdentifiers().id).toBe('overlap-btn-1');
      expect(Identifiers.get('overlap-btn-1')).toBeTruthy();

      // Classes
      expect(el.classList.contains('id-cls')).toBe(true);
      expect(el.classList.contains('user-cls')).toBe(true);
      expect(el.classList.contains('fw-shape--svg')).toBe(true);
      ref.setClass('updated-user-cls');
      expect(el.classList.contains('updated-user-cls')).toBe(true);
      expect(el.classList.contains('user-cls')).toBe(false);

      // ARIA & HTML attributes
      expect(el.getAttribute('aria-label')).toBe('Overlap Action Button');
      expect(ref.getHtmlAttribute('title')).toBe('Tooltip text');
      expect(ref.getHtmlAttribute('data-testid')).toBe('ov-btn');
      ref.setHtmlAttribute('data-state', 'active');
      expect(el.getAttribute('data-state')).toBe('active');
      ref.removeHtmlAttribute('data-state');
      expect(el.hasAttribute('data-state')).toBe(false);

      // CSS updates & stale-property clearing
      expect(el.style.opacity).toBe('0.95');
      ref.setCss({ fontWeight: '700' });
      expect(el.style.fontWeight).toBe('700');
      expect(el.style.opacity).toBe('');

      // Identifier update unregisters old id
      ref.setIdentifiers({ id: 'overlap-btn-2', name: 'overlapAction2' });
      expect(el.id).toBe('overlap-btn-2');
      expect(Identifiers.get('overlap-btn-1')).toBeNull();

      // Destroy unregisters identifiers cleanly
      ref.destroy();
      expect(Identifiers.get('overlap-btn-2')).toBeNull();
    });

    it('supports link/href attributes, events, and disabled guarding', () => {
      UI.createOverlapShape('reg-link-ev', { pill: 40, oval: 60 });
      const onClick = vi.fn();

      const ref = UI.createCard('reg-link-ev', {
        content: 'Clickable Card',
        href: 'https://example.com',
        target: '_blank',
        events: { click: onClick },
        dimensions: { width: 220, height: 80 },
        reference: false,
      });

      const el = ref.getElement();
      expect(ref.getHref()).toBe('https://example.com');
      expect(ref.getTarget()).toBe('_blank');
      expect(el.getAttribute('data-href')).toBe('https://example.com');
      expect(el.getAttribute('tabindex')).toBe('0');
      expect(el.getAttribute('data-rel')).toBe('noopener noreferrer');

      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      el.click();
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(openSpy).toHaveBeenCalled();

      ref.destroy();
      el.click();
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('supports Text child component composition inside content', () => {
      UI.createOverlapShape('reg-text-child', { square: 30, rectangle: 70 });
      const ref = UI.createButton('reg-text-child', {
        content: {
          variant: 'gradient',
          content: 'Overlap Gradient',
          fill: { stops: ['#fde047', '#38bdf8'] },
        },
        dimensions: { width: 240, height: 70 },
        reference: false,
      });

      const el = ref.getElement();
      expect(el.textContent).toContain('Overlap Gradient');
      expect(el.querySelector('.fw-text')).not.toBeNull();
      ref.destroy();
    });

    it('supports nested overlap shape inside a Button content slot (non-interactive <span>)', () => {
      UI.createOverlapShape('reg-nested-ov', { circle: 50, star: 50 });
      const btn = UI.createButton('rectangle', {
        content: {
          shape: 'reg-nested-ov',
          dimensions: { width: 40, height: 40 },
          fill: '#f59e0b',
        },
        dimensions: { width: 160, height: 64 },
      });

      expect(btn).not.toBeNull();
      expect(btn.querySelectorAll('button').length).toBe(0); // No nested <button>
      expect(btn.querySelectorAll('svg').length).toBeGreaterThanOrEqual(1);
    });

    it('returns raw DOM element by default and ComponentReference when reference: false', () => {
      UI.createOverlapShape('reg-ref-mode', { square: 50, triangle: 50 });
      const domEl = UI.createButton('reg-ref-mode', { content: 'DOM' });
      expect(domEl).toBeInstanceOf(HTMLElement);
      expect(domEl.tagName).toBe('BUTTON');

      const ref = UI.createButton('reg-ref-mode', { content: 'Ref', reference: false });
      expect(typeof ref.getElement).toBe('function');
      expect(typeof ref.setFill).toBe('function');
      expect(typeof ref.destroy).toBe('function');
      ref.destroy();
    });

    it('adopts an existing DOM element cleanly', () => {
      UI.createOverlapShape('reg-adopt', { hexagon: 50, oval: 50 });
      const existing = document.createElement('button');
      existing.id = 'pre-existing-ov';
      existing.className = 'legacy-btn';
      document.body.appendChild(existing);

      const el = UI.createButton('reg-adopt', {
        element: existing,
        content: 'Adopted',
        dimensions: { width: 200, height: 60 },
      });

      expect(el).toBe(existing);
      expect(el.id).toBe('pre-existing-ov');
      expect(el.classList.contains('legacy-btn')).toBe(true);
      expect(el.querySelector('svg')).not.toBeNull();
    });

    it('applies declared width/height from UI.createOverlapShape when host dimensions are auto', () => {
      UI.createOverlapShape(
        'reg-default-dims',
        { square: 20, oval: 60, triangle: 20 },
        { width: 300, height: 100 }
      );
      const btn = UI.createButton('reg-default-dims', { content: 'Auto Size' });
      expect(btn.style.width).toBe('300px');
      expect(btn.style.height).toBe('100px');
    });
  });

  describe('3. Full Shape Engine features on overlap shapes', () => {
    it('supports gradients, patterns, shimmer, spotlight, bevel, glass, shadow, and rotation', () => {
      UI.createOverlapShape('reg-visuals', { square: 30, oval: 40, triangle: 30 });
      const ref = UI.createButton('reg-visuals', {
        content: 'FX',
        dimensions: { width: 260, height: 90 },
        shape: { angle: 12, rotateText: true },
        fill: {
          type: 'linear',
          angle: 90,
          stops: [
            { offset: '0%', color: '#38bdf8' },
            { offset: '100%', color: '#a855f7' },
          ],
          pattern: { type: 'dots', color: 'rgba(255,255,255,0.2)', size: 8 },
          shimmer: { trigger: 'always' },
          spotlight: { radius: '40%' },
          bevel: true,
          glass: true,
        },
        stroke: {
          type: 'solid',
          colors: ['#ffffff', '#38bdf8', '#f43f5e'],
          widths: [2, 3, 2],
          dashArray: ['4 2', '', '6 3'],
          marchingAnts: true,
          glow: '0 0 8px #38bdf8',
        },
        shadow: '0 6px 18px rgba(0,0,0,0.35)',
        reference: false,
      });

      const el = ref.getElement();
      const svg = el.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg.style.transform).toContain('rotate(12deg)');
      expect(svg.style.filter).toContain('drop-shadow');
      expect(svg.querySelector('.fw-shape__fill').getAttribute('fill')).toContain('url(#');
      expect(el.classList.contains('fw-shape--shimmer-always')).toBe(true);
      expect(el.classList.contains('fw-shape--marching-ants')).toBe(true);
      expect(el.querySelector('.fw-shape__glass').hidden).toBe(false);
      expect(svg.querySelectorAll('.fw-shape__edge').length).toBe(3);

      // Switch to gradient stroke & custom zigzag stroke
      ref.setStroke({ type: 'zigzag', colors: 'gradient', widths: 2 });
      expect(svg.querySelector('.fw-shape__stroke-edge--0').style.display).not.toBe('none');

      // Live switch from overlap -> CSS-mode shape (rectangle) -> back to overlap
      ref.setShape({ type: 'rectangle' });
      ref.setStroke({ type: 'solid', colors: '#111111', widths: 1, dashArray: '', marchingAnts: false, glow: '' });
      ref.setFill({ color: '#2563eb', stops: null, pattern: null, shimmer: null, spotlight: null, bevel: false, glass: false });
      ref.setShape({ angle: 0 });
      expect(el.classList.contains('fw-shape--css')).toBe(true);

      ref.setShape({ type: 'reg-visuals' });
      expect(el.classList.contains('fw-shape--svg')).toBe(true);

      ref.destroy();
    });

    it('auto-contrasts text color on dark vs light fills', () => {
      UI.createOverlapShape('reg-contrast', { square: 50, pill: 50 });
      const ref = UI.createButton('reg-contrast', {
        content: 'Contrast',
        fill: '#0f172a',
        dimensions: { width: 180, height: 60 },
        reference: false,
      });
      const el = ref.getElement();
      expect(el.style.color).toMatch(/#fff|rgb\(255,\s*255,\s*255\)/i);

      ref.setFill('#f8fafc');
      expect(el.style.color).toMatch(/#0f172a|rgb\(15,\s*23,\s*42\)/i);
      ref.destroy();
    });
  });

  describe('4. Cross-component regression across ALL shape-enabled components', () => {
    it('works across all 18 shape-enabled component types', () => {
      UI.createOverlapShape('reg-omni', { square: 20, oval: 60, triangle: 20 });

      const cases = [
        () => UI.createButton('reg-omni', { content: 'Btn' }),
        () => UI.createCard('reg-omni', { content: 'Card' }),
        () => UI.createTable('reg-omni', { columns: ['A'], rows: [['1']] }),
        () => UI.createInput('reg-omni', { placeholder: 'Input' }),
        () => UI.createTextarea('reg-omni', { placeholder: 'Area' }),
        () => UI.createSelect('reg-omni', { options: ['One', 'Two'] }),
        () => UI.createCheckbox('reg-omni', { label: 'Check' }),
        () => UI.createRadio('reg-omni', { label: 'Radio', name: 'r-ov' }),
        () => UI.createLink('reg-omni', { content: 'Link', href: '#' }),
        () => UI.createImage('reg-omni', { src: 'test.png', alt: 'img' }),
        () => UI.createList('reg-omni', { items: ['Item 1'] }),
        () => UI.createDialog('reg-omni', { content: 'Dialog' }),
        () => UI.createAccordion('reg-omni', { items: [{ title: 'T', content: 'C' }] }),
        () => UI.createVideo('reg-omni', { src: 'v.mp4' }),
        () => UI.createAudio('reg-omni', { src: 'a.mp3' }),
        () => UI.createCanvas('reg-omni', { dimensions: { width: 160, height: 80 } }),
        () => UI.createProgress('reg-omni', { value: 50, max: 100 }),
        () => UI.createMeter('reg-omni', { value: 0.6, min: 0, max: 1 }),
      ];

      for (const factory of cases) {
        const result = factory();
        expect(result).not.toBeNull();
        const el = typeof result.getElement === 'function' ? result.getElement() : result;
        expect(el).toBeInstanceOf(HTMLElement);
        expect(el.querySelector('svg')).not.toBeNull();
        if (typeof result.destroy === 'function') result.destroy();
      }
    });
  });

  describe('5. Path translation & edge-case resilience', () => {
    it('translates H, V, C, S, Q, T, A and preserves relative lowercase commands', () => {
      const input = 'M 0 0 H 10 V 20 C 1 2 3 4 5 6 S 7 8 9 10 Q 1 2 3 4 T 5 6 A 10 20 0 1 0 30 40 l 5 5 z';
      const out = translateSvgPath(input, 100, 50);
      expect(out).toContain('M 100 50');
      expect(out).toContain('H 110');
      expect(out).toContain('V 70');
      expect(out).toContain('C 101 52 103 54 105 56');
      expect(out).toContain('S 107 58 109 60');
      expect(out).toContain('Q 101 52 103 54');
      expect(out).toContain('T 105 56');
      expect(out).toContain('A 10 20 0 1 0 130 90');
      expect(out).toContain('l 5 5 z');
    });

    it('falls back cleanly to bounding rect if a sub-shape throws during buildGeometry', () => {
      class ThrowingShape extends Shape {
        static shapeName = 'reg-throwing';
        buildGeometry() {
          throw new Error('boom');
        }
      }
      UI.registerShape('reg-throwing', ThrowingShape);
      const { ShapeClass } = createOverlapShapeClass('reg-safe-fallback', {
        'reg-throwing': 50,
        square: 50,
      });
      const inst = new ShapeClass();
      const geom = inst.buildGeometry(200, 100);
      expect(geom.edges[0]).toBe('M 0 0 L 100 0 L 100 100 L 0 100 Z');
      expect(geom.edges[1]).toBeTruthy();
    });

    it('handles tiny dimensions without crashing or returning negative safe padding', () => {
      const { ShapeClass } = createOverlapShapeClass('reg-tiny', {
        square: 20,
        oval: 60,
        triangle: 20,
      });
      const inst = new ShapeClass();
      const pad = inst.getSafePadding(10, 10);
      expect(pad.top).toBeGreaterThanOrEqual(0);
      expect(pad.left).toBeGreaterThanOrEqual(0);
      expect(pad.left + pad.right).toBeLessThan(10);
      expect(pad.top + pad.bottom).toBeLessThan(10);

      const geom = inst.buildGeometry(10, 10);
      expect(geom.fillPath).not.toContain('NaN');
    });

    it('handles single-shape overlap (100% and <100%)', () => {
      expect(normalizeOverlapEntries({ star: 45 }).entries[0].percentage).toBe(100);
      expect(normalizeOverlapEntries({ star: 250 }).entries[0].percentage).toBe(100);
    });
  });
});
