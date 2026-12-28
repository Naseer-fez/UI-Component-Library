// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, ShapeRegistry } from '../UI.js';
import {
  translateSvgPath,
  normalizeOverlapEntries,
  createOverlapShapeClass,
} from '../Components/Shapes/OverlapShape.js';

describe('OverlapShape & UI.createOverlapShape', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('normalizeOverlapEntries', () => {
    it('keeps exact 100% distributions unchanged', () => {
      const { entries, error } = normalizeOverlapEntries({
        square: 20,
        oval: 60,
        triangle: 20,
      });
      expect(error).toBeNull();
      expect(entries).toHaveLength(3);
      expect(entries.map((e) => [e.name, e.percentage, e.startPct, e.endPct])).toEqual([
        ['square', 20, 0, 20],
        ['oval', 60, 20, 80],
        ['triangle', 20, 80, 100],
      ]);
    });

    it('assigns remaining percentage to the last shape when sum < 100', () => {
      const { entries, error } = normalizeOverlapEntries({
        square: 20,
        oval: 60,
      });
      expect(error).toBeNull();
      expect(entries.map((e) => [e.name, e.percentage, e.startPct, e.endPct])).toEqual([
        ['square', 20, 0, 20],
        ['oval', 80, 20, 100],
      ]);
    });

    it('normalizes proportionally when sum > 100', () => {
      const { entries, error } = normalizeOverlapEntries({
        square: 60,
        oval: 60,
        triangle: 80,
      });
      expect(error).toBeNull();
      expect(entries.map((e) => e.percentage)).toEqual([30, 30, 40]);
      expect(entries[entries.length - 1].endPct).toBe(100);
    });

    it('handles rounding remainder on the last entry when proportional scaling repeats', () => {
      const { entries, error } = normalizeOverlapEntries({
        square: 50,
        oval: 50,
        triangle: 50,
      });
      expect(error).toBeNull();
      const total = entries.reduce((acc, e) => acc + e.percentage, 0);
      expect(total).toBeCloseTo(100, 4);
      expect(entries[entries.length - 1].endPct).toBe(100);
    });

    it('rejects empty, unknown, non-positive, and non-numeric inputs', () => {
      expect(normalizeOverlapEntries({}).error).not.toBeNull();
      expect(normalizeOverlapEntries(null).error).not.toBeNull();
      expect(normalizeOverlapEntries([]).error).not.toBeNull();
      expect(normalizeOverlapEntries({ nonexistent: 50 }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: 0, oval: 100 }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: -20, oval: 120 }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: NaN }).error).not.toBeNull();
      expect(normalizeOverlapEntries({ square: 'abc' }).error).not.toBeNull();
    });
  });

  describe('translateSvgPath', () => {
    it('translates absolute M, L, A, Z commands without altering arc radii or flags', () => {
      const translated = translateSvgPath(
        'M 0 0 L 40 0 A 20 10 0 0 1 40 20 Z',
        100,
        15
      );
      expect(translated).toBe('M 100 15 L 140 15 A 20 10 0 0 1 140 35 Z');
    });

    it('translates implicit lineto coordinates following M', () => {
      expect(translateSvgPath('M 1 2 3 4 Z', 10, 20)).toBe('M 11 22 13 24 Z');
    });
  });

  describe('geometry modes & dimensions', () => {
    it('builds horizontal (default) slices across custom width and height', () => {
      const { ShapeClass, error } = createOverlapShapeClass(
        'test-horiz',
        { square: 20, oval: 60, triangle: 20 },
        { width: 300, height: 100 }
      );
      expect(error).toBeNull();
      expect(ShapeClass.overlapConfig.direction).toBe('horizontal');

      const instance = new ShapeClass();
      expect(instance.supportsCssMode()).toBe(false);
      expect(instance.getSegmentCount()).toBe(3);

      const geom = instance.buildGeometry(300, 100);
      expect(geom.edges).toHaveLength(3);
      // 3 subpaths combined into fillPath
      expect((geom.fillPath.match(/Z/g) || []).length).toBeGreaterThanOrEqual(3);
      // First slice (0..60) starts at x<=60; third slice starts at x>=240
      expect(geom.edges[2]).toContain('270');
    });

    it('builds vertical slices along the height axis', () => {
      const { ShapeClass, error } = createOverlapShapeClass(
        'test-vert',
        { square: 25, circle: 50, hexagon: 25 },
        { direction: 'vertical', width: 120, height: 200 }
      );
      expect(error).toBeNull();
      const instance = new ShapeClass();
      const geom = instance.buildGeometry(120, 200);
      expect(geom.edges).toHaveLength(3);
      expect(geom.edges[0]).toContain('M');
      expect(geom.edges[1]).toContain('A'); // circle arc
      expect(geom.edges[2]).toContain('175'); // hexagon centered at y = 175 in [150..200] slice
    });

    it('builds layered overlapping shapes centered inside the box', () => {
      const { ShapeClass, error } = createOverlapShapeClass(
        'test-layer',
        { square: 100, oval: 60, star: 40 },
        { direction: 'layered' }
      );
      expect(error).toBeNull();
      const instance = new ShapeClass();
      const geom = instance.buildGeometry(200, 100);
      expect(geom.edges).toHaveLength(3);
      expect(geom.edges[1]).toContain('A'); // oval arc
      expect(geom.fillPath.length).toBeGreaterThan(geom.edges[0].length);
    });

    it('rejects invalid name and direction via ErrorHandler', () => {
      expect(createOverlapShapeClass('', { square: 100 }).error).not.toBeNull();
      expect(
        createOverlapShapeClass('bad-dir', { square: 100 }, { direction: 'diagonal' }).error
      ).not.toBeNull();
    });
  });

  describe('UI.createOverlapShape & cross-component integration', () => {
    it('registers via UI.createOverlapShape and appears in UI.getShapes()', () => {
      const ok = UI.createOverlapShape(
        'sq-oval-tri',
        { square: 20, oval: 60, triangle: 20 },
        { width: 240, height: 80 }
      );
      expect(ok).toBe(true);
      expect(UI.getShapes()).toContain('sq-oval-tri');
      expect(ShapeRegistry.isAllowed('sq-oval-tri', ['rectangle', 'square'])).toBe(true);
    });

    it('logs error and returns false on invalid UI.createOverlapShape input', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createOverlapShape('bad-overlap', { missingShape: 50 })).toBe(false);
      expect(spy).toHaveBeenCalled();
    });

    it('renders inside Button with SVG mode, custom dimensions, and live updates', () => {
      UI.createOverlapShape('btn-combo', { square: 20, oval: 60, triangle: 20 });
      const ref = UI.createButton('btn-combo', {
        content: 'Combo Action',
        dimensions: { width: 260, height: 84 },
        fill: '#2563eb',
        stroke: { colors: ['#38bdf8', '#a855f7', '#f43f5e'], widths: 2 },
        reference: false,
      });

      expect(ref).not.toBeNull();
      const el = ref.getElement();
      expect(el.classList.contains('fw-shape--svg')).toBe(true);
      const svg = el.querySelector('svg');
      expect(svg).not.toBeNull();
      const edgePaths = svg.querySelectorAll('.fw-shape__edge');
      expect(edgePaths.length).toBe(3);

      // Live updates preserve element and re-render cleanly
      ref.setFill('#10b981');
      expect(svg.querySelector('.fw-shape__fill').getAttribute('fill')).toBe('#10b981');
      ref.destroy();
    });

    it('renders across Card and restricted-shape Input components', () => {
      UI.createOverlapShape('universal-combo', { pill: 40, rectangle: 60 });

      const card = UI.createCard('universal-combo', {
        content: 'Overlap Card',
        dimensions: { width: 280, height: 120 },
      });
      expect(card).not.toBeNull();
      expect(card.querySelector('svg')).not.toBeNull();

      const input = UI.createInput('universal-combo', {
        placeholder: 'Overlap Input',
        dimensions: { width: 240, height: 52 },
      });
      expect(input).not.toBeNull();
      expect(input.querySelector('svg')).not.toBeNull();
    });
  });
});
