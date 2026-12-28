// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, ShapeRegistry, Identifiers } from '../UI.js';
import {
  normalizeOverlapEntries,
  createOverlapShapeClass,
} from '../Components/Shapes/OverlapShape.js';

describe('OverlapShape Deep Stress & Edge-Case Testing', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    vi.restoreAllMocks();
  });

  describe('1. Nested overlap shapes & cycle detection', () => {
    it('supports nesting one overlap shape inside another across all directions (valid DAG)', () => {
      expect(UI.createOverlapShape('stress-inner', { square: 40, circle: 60 }, { direction: 'vertical' })).toBe(true);
      expect(
        UI.createOverlapShape(
          'stress-outer',
          { 'stress-inner': 50, triangle: 50 },
          { direction: 'horizontal', width: 320, height: 100 }
        )
      ).toBe(true);

      const btn = UI.createButton('stress-outer', { content: 'Nested DAG' });
      expect(btn).not.toBeNull();
      const fillD = btn.querySelector('.fw-shape__fill')?.getAttribute('d') || '';
      expect(fillD).toContain('M');
      expect(fillD).not.toContain('NaN');
      expect(fillD).not.toContain('undefined');
      expect(btn.querySelectorAll('.fw-shape__edge').length).toBe(2);
    });

    it('detects indirect circular reference (A -> B -> A)', () => {
      expect(UI.createOverlapShape('stress-cycle-a', { square: 100 })).toBe(true);
      expect(UI.createOverlapShape('stress-cycle-b', { 'stress-cycle-a': 60, oval: 40 })).toBe(true);

      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const ok = UI.createOverlapShape('stress-cycle-a', { 'stress-cycle-b': 50, square: 50 });
      expect(ok).toBe(false);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('2. Percentage precision, scaling & large shape counts', () => {
    it('handles 20 shapes summing to < 100, = 100, and > 100 with exact 100% end boundary', () => {
      const shapes = ['square', 'oval', 'triangle', 'circle', 'pill', 'hexagon', 'star', 'pentagon', 'octagon', 'rectangle'];

      // 20 entries summing to 60 (< 100 -> remainder 40 goes to last)
      const underMap = {};
      for (let i = 0; i < 20; i++) underMap[`${shapes[i % shapes.length]}`] = 3;
      const underRes = normalizeOverlapEntries(underMap);
      expect(underRes.error).toBeNull();
      expect(underRes.entries[underRes.entries.length - 1].endPct).toBe(100);
      expect(underRes.entries.reduce((s, e) => s + e.percentage, 0)).toBeCloseTo(100, 4);

      // Large values (> 100 -> proportional)
      const hugeRes = normalizeOverlapEntries({ square: 10000, oval: 20000, triangle: 70000 });
      expect(hugeRes.error).toBeNull();
      expect(hugeRes.entries.map((e) => e.percentage)).toEqual([10, 20, 70]);
      expect(hugeRes.entries[2].endPct).toBe(100);

      // Very small decimals
      const tinyRes = normalizeOverlapEntries({ square: 0.01, oval: 0.02, triangle: 99.97 });
      expect(tinyRes.error).toBeNull();
      expect(tinyRes.entries.reduce((s, e) => s + e.percentage, 0)).toBeCloseTo(100, 4);
      expect(tinyRes.entries[2].endPct).toBe(100);
    });

    it('rejects Infinity, -Infinity, null, undefined, and empty string percentages', () => {
      expect(normalizeOverlapEntries({ square: Infinity }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: -Infinity }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: null }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: undefined }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: '' }).error).not.toBeNull();
    });

    it('handles mixed-case/whitespace shape names and direction options', () => {
      const { ShapeClass, error } = createOverlapShapeClass(
        '  Stress-Case  ',
        { '  Square ': 30, 'OVAL': 70 },
        { direction: '  VERTICAL  ', width: -50, height: 'invalid' }
      );
      expect(error).toBeNull();
      expect(ShapeClass.shapeName).toBe('stress-case');
      expect(ShapeClass.overlapConfig.direction).toBe('vertical');
      // Invalid width/height safely become null
      expect(ShapeClass.overlapConfig.width).toBeNull();
      expect(ShapeClass.overlapConfig.height).toBeNull();
    });

    it('allows valid re-registration to update geometry and segment count', () => {
      expect(UI.createOverlapShape('stress-rereg', { square: 50, oval: 50 })).toBe(true);
      const b1 = UI.createButton('stress-rereg', { content: 'V1', dimensions: { width: 200, height: 60 } });
      expect(b1.querySelectorAll('.fw-shape__edge').length).toBe(2);

      expect(UI.createOverlapShape('stress-rereg', { square: 20, oval: 30, triangle: 20, star: 30 })).toBe(true);
      const b2 = UI.createButton('stress-rereg', { content: 'V2', dimensions: { width: 200, height: 60 } });
      expect(b2.querySelectorAll('.fw-shape__edge').length).toBe(4);
    });
  });

  describe('3. Safe padding & geometry invariants across extreme dimensions', () => {
    it('keeps safe padding strictly inside box bounds and avoids NaN across dimension matrix', () => {
      UI.createOverlapShape('stress-matrix', { square: 15, oval: 55, triangle: 30 });
      const Cls = ShapeRegistry.get('stress-matrix');
      const inst = new Cls();

      const sizes = [
        [1, 1],
        [10, 10],
        [44, 44],
        [120, 56],
        [500, 40],
        [40, 500],
        [1000, 800],
      ];

      for (const [w, h] of sizes) {
        const pad = inst.getSafePadding(w, h);
        expect(pad.top).toBeGreaterThanOrEqual(0);
        expect(pad.right).toBeGreaterThanOrEqual(0);
        expect(pad.bottom).toBeGreaterThanOrEqual(0);
        expect(pad.left).toBeGreaterThanOrEqual(0);
        if (w >= 4) expect(pad.left + pad.right).toBeLessThan(w);
        if (h >= 4) expect(pad.top + pad.bottom).toBeLessThan(h);

        const geom = inst.buildGeometry(w, h);
        expect(geom.fillPath).not.toContain('NaN');
        expect(geom.edges).toHaveLength(3);
      }
    });
  });

  describe('4. Live updates, switching between overlap shapes, partial strokes & theme reactivity', () => {
    it('switches cleanly between overlap shapes with different segment counts', () => {
      UI.createOverlapShape('stress-2seg', { square: 50, pill: 50 });
      UI.createOverlapShape('stress-5seg', {
        square: 20,
        oval: 20,
        triangle: 20,
        hexagon: 20,
        star: 20,
      });

      const ref = UI.createButton('stress-2seg', {
        content: 'Switch',
        dimensions: { width: 240, height: 70 },
        stroke: { colors: ['#38bdf8'], widths: 2 },
        reference: false,
      });

      const el = ref.getElement();
      expect(el.querySelectorAll('.fw-shape__edge').length).toBe(2);

      ref.setShape({ type: 'stress-5seg' });
      expect(el.querySelectorAll('.fw-shape__edge').length).toBe(5);

      ref.setDimensions({ width: 80, height: 220 });
      const svg = el.querySelector('svg');
      expect(svg.getAttribute('viewBox')).toBe('-28 -28 136 276');

      ref.setStroke({ colors: ['#f43f5e', '#10b981'], widths: [3, 2] });
      const edges = el.querySelectorAll('.fw-shape__edge');
      expect(edges[0].getAttribute('stroke')).toBe('#f43f5e');
      expect(edges[1].getAttribute('stroke')).toBe('#10b981');
      // Remaining edges padded with theme default color (#111111 in light mode)
      expect(edges[2].getAttribute('stroke')).toBe('#111111');

      ref.destroy();
    });

    it('creates and destroys 20 overlap-shaped components without leaking IDs or nodes', () => {
      UI.createOverlapShape('stress-cleanup', { square: 30, oval: 40, triangle: 30 });
      const refs = [];
      for (let i = 0; i < 20; i++) {
        refs.push(
          UI.createButton('stress-cleanup', {
            content: `Item ${i}`,
            identifiers: { id: `stress-id-${i}` },
            dimensions: { width: 160, height: 52 },
            reference: false,
          })
        );
      }

      expect(document.querySelectorAll('button').length).toBe(20);
      expect(Identifiers.get('stress-id-19')).toBeTruthy();

      for (const r of refs) {
        r.destroy();
      }
      for (let i = 0; i < 20; i++) {
        expect(Identifiers.get(`stress-id-${i}`)).toBeNull();
      }
    });
  });
});
