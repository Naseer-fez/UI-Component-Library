// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, Stroke } from '../UI.js';

describe('Strokes System & Shape Integration', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('lists all 9 single-word lowercase stroke types', () => {
    const strokes = UI.getStrokes();
    expect(strokes).toEqual(
      expect.arrayContaining([
        'solid',
        'zigzag',
        'circlezig',
        'shape',
        'brush',
        'spaghetti',
        'vapour',
        'oil',
        'gapfill',
      ])
    );
    for (const name of strokes) {
      expect(name).toMatch(/^[a-z0-9]+$/);
    }
  });

  it('creates a Stroke instance via UI.createStroke without mounting to document.body', () => {
    const stroke = UI.createStroke('zigzag', {
      colors: '#38bdf8',
      widths: 2,
      inverse: true,
      amplitude: 8,
    });
    expect(stroke).toBeInstanceOf(Stroke);
    expect(stroke.getType()).toBe('zigzag');
    expect(stroke.getOptions().inverse).toBe(true);
    expect(stroke.getOptions().amplitude).toBe(8);
    expect(document.body.children.length).toBe(0);
  });

  it('rejects unknown stroke types and invalid registerStroke names via ErrorHandler', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(UI.createStroke('nonexistent')).toBeNull();
    expect(UI.registerStroke('zig-zag', class extends Stroke {})).toBe(false);
    expect(UI.registerStroke('zig_zag', class extends Stroke {})).toBe(false);
    expect(UI.registerStroke('zigZag', class extends Stroke {})).toBe(false);
    expect(UI.registerStroke('validcustom', {})).toBe(false);

    const badBtn = UI.createButton('rectangle', {
      content: 'Bad',
      stroke: { type: 'unknownstroke' },
    });
    expect(badBtn).toBeNull();

    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('allows registering a custom single-word Stroke subclass', () => {
    class DottedCustomStroke extends Stroke {
      static strokeName = 'customdot';
    }
    expect(UI.registerStroke('customdot', DottedCustomStroke)).toBe(true);
    expect(UI.getStrokes()).toContain('customdot');
    const inst = UI.createStroke('customdot', { widths: 3 });
    expect(inst).toBeInstanceOf(DottedCustomStroke);
  });

  it('renders zigzag and circlezig with inverse and radius options on shaped components', () => {
    const btnNormal = UI.createButton('rectangle', {
      content: 'Zig',
      dimensions: { width: 160, height: 60 },
      stroke: { type: 'zigzag', colors: '#fff', widths: 2, inverse: false },
    });
    const btnInv = UI.createButton('rectangle', {
      content: 'Zig Inv',
      dimensions: { width: 160, height: 60 },
      stroke: UI.createStroke('zigzag', { colors: '#fff', widths: 2, inverse: true }),
    });

    const dNormal = btnNormal.querySelector('.fw-shape__stroke-edge--0 path')?.getAttribute('d');
    const dInv = btnInv.querySelector('.fw-shape__stroke-edge--0 path')?.getAttribute('d');
    expect(dNormal).toBeTruthy();
    expect(dInv).toBeTruthy();
    expect(dNormal).not.toBe(dInv);

    const circleZigCard = UI.createCard('circle', {
      content: 'Curved',
      dimensions: { width: 120, height: 120 },
      stroke: UI.createStroke('circlezig', {
        colors: '#fde047',
        widths: 2,
        radius: 0.75,
        inverse: true,
      }),
    });
    const czPath = circleZigCard.querySelector('.fw-shape__stroke-edge--0 path')?.getAttribute('d');
    expect(czPath).toContain('C ');
  });

  it('renders shape, brush, spaghetti, vapour, oil, and gapfill strokes on any shape', () => {
    const types = [
      { type: 'shape', shape: 'star' },
      { type: 'brush' },
      { type: 'spaghetti', strands: 4 },
      { type: 'vapour', density: 1.2 },
      { type: 'oil' },
      { type: 'gapfill', shape: 'square' },
    ];

    for (const cfg of types) {
      const btn = UI.createButton('hexagon', {
        content: cfg.type,
        dimensions: { width: 150, height: 70 },
        stroke: { ...cfg, colors: '#ffffff', widths: 2 },
      });
      expect(btn).not.toBeNull();
      expect(btn.classList.contains('fw-shape--svg')).toBe(true);
      const edgeGroup = btn.querySelector('.fw-shape__stroke-edge--0');
      expect(edgeGroup).not.toBeNull();
      expect(edgeGroup.children.length).toBeGreaterThan(0);
    }
  });

  it('supports live setStroke updates between CSS solid mode and SVG custom strokes', () => {
    const ref = UI.createButton('rectangle', {
      content: 'Live',
      dimensions: { width: 160, height: 56 },
      fill: '#2563eb',
      stroke: { colors: '#ffffff', widths: 2 },
      reference: false,
    });

    const el = ref.getElement();
    expect(el.classList.contains('fw-shape--css')).toBe(true);

    ref.setStroke(UI.createStroke('spaghetti', { colors: '#38bdf8', widths: 2, strands: 3 }));
    expect(el.classList.contains('fw-shape--svg')).toBe(true);
    expect(el.querySelectorAll('.fw-shape__stroke-edge--0 path').length).toBe(3);

    ref.setStroke({ type: 'solid', colors: '#ffffff', widths: 2 });
    expect(el.classList.contains('fw-shape--css')).toBe(true);
  });
});
