// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, Shape } from '../UI.js';
import { Gateway } from '../Components/Core/Gateway.js';
import { BaseComponent } from '../Components/Core/BaseComponent.js';
import { PolygonShape } from '../Components/Shapes/PolygonShape.js';
import { ShapeRegistry } from '../Components/Shapes/ShapeRegistry.js';

describe('Common Shapes Engine, ShapeRegistry, CSS/SVG Hybrid & ShapedButton', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  it('registers all built-in shapes and creates buttons for each via UI.createButton()', () => {
    const builtIns = [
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
    ];
    const registered = UI.getShapes();
    for (const s of builtIns) {
      expect(registered).toContain(s);
      const el = UI.createButton(s, {
        content: s.toUpperCase(),
        fill: '#2563eb',
      });
      expect(el).toBeInstanceOf(HTMLButtonElement);
      expect(el.className).toContain('fw-btn--shaped');
      expect(el.className).toContain(`fw-btn--${s}`);
      expect(el.querySelector('.fw-btn__label').textContent).toBe(s.toUpperCase());
    }
  });

  it('supports dynamic UI.registerShape() with a minimal custom PolygonShape subclass', () => {
    class DiamondShape extends PolygonShape {
      static shapeName = 'diamond';
      static defaultSides = 4;
      static defaultStartAngle = -90;

      getSafePadding(w, h) {
        return {
          top: Math.round(h * 0.25),
          right: Math.round(w * 0.25),
          bottom: Math.round(h * 0.25),
          left: Math.round(w * 0.25),
        };
      }
    }

    expect(UI.registerShape('diamond', DiamondShape)).toBe(true);
    expect(UI.getShapes()).toContain('diamond');

    const btn = UI.createButton('diamond', {
      content: 'Gem',
      dimensions: { width: 140, height: 100 },
      fill: '#8b5cf6',
      stroke: { colors: ['#ddd6fe', '#c4b5fd'], widths: 2 },
    });
    expect(btn).toBeInstanceOf(HTMLButtonElement);
    expect(btn.className).toContain('fw-btn--diamond');
    expect(btn.querySelectorAll('.fw-shape__edge')).toHaveLength(4);
    const padWrap = btn.querySelector('.fw-btn__content');
    expect(padWrap.style.paddingTop).toBe('25px');
    expect(padWrap.style.paddingRight).toBe('35px');
    expect(padWrap.style.paddingBottom).toBe('25px');
    expect(padWrap.style.paddingLeft).toBe('35px');

    // Invalid registerShape inputs fail cleanly
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(UI.registerShape('', DiamondShape)).toBe(false);
    expect(UI.registerShape('not-a-shape', class NotAShape {})).toBe(false);
    expect(errSpy).toHaveBeenCalledTimes(2);
    errSpy.mockRestore();

    ShapeRegistry._registry.delete('diamond');
  });

  it('enforces per-component shape allowlists via Gateway and ShapeRegistry', () => {
    class MockPanel extends BaseComponent {
      constructor(attributes = {}, shapeName = 'rectangle', options = {}) {
        super(attributes, 'fw-panel', 'div');
        const { ShapeClass, error } = ShapeRegistry.resolve(
          shapeName,
          options.allowedShapes,
          'MockPanel'
        );
        this._shapeInitError = error;
        if (ShapeClass) {
          this._shape = new ShapeClass({ classPrefix: 'fw-panel' });
          this._shape.mount(this.element);
        }
      }
      validateAndRender() {
        if (this._shapeInitError) return this._shapeInitError;
        this._shape.render(200, 120);
        return null;
      }
    }

    const panelDef = Gateway.defineComponent('Panel', {
      schema: { reference: ['boolean'], className: ['string'] },
      allowedShapes: ['rectangle', 'square', 'pill'],
      shapeComponentClass: MockPanel,
    });

    const okEl = panelDef.create('pill', {});
    expect(okEl).toBeInstanceOf(HTMLElement);
    expect(okEl.classList.contains('fw-shape--css')).toBe(true);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const disallowedEl = panelDef.create('triangle', {});
    expect(disallowedEl).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('not allowed'));
    errSpy.mockRestore();

    Gateway._components.delete('panel');
  });

  it('switches seamlessly between CSS mode and SVG mode on live updates without recreating host DOM', () => {
    const ref = UI.createButton('rectangle', {
      content: 'Hybrid',
      reference: false,
      dimensions: { width: 160, height: 56 },
      shape: { cornerRadius: 12 },
      fill: '#2563eb',
      stroke: { colors: '#ffffff', widths: 2 },
      shadow: '0 4px 12px rgba(0,0,0,0.3)',
    });
    const el = ref.getElement();

    // Starts in pure CSS mode (zero <svg> nodes)
    expect(ref.getShapeMode()).toBe('css');
    expect(el.classList.contains('fw-shape--css')).toBe(true);
    expect(el.querySelector('svg')).toBeNull();
    expect(el.style.borderRadius).toBe('12px');
    expect(el.style.border).toContain('2px solid');

    // Promote to SVG mode when shimmer or multi-segment stroke is applied
    ref.setFill({ shimmer: { trigger: 'always' } });
    expect(ref.getShapeMode()).toBe('svg');
    expect(el.classList.contains('fw-shape--svg')).toBe(true);
    expect(el.querySelector('.fw-shape__svg')).toBeTruthy();
    expect(el.style.border).toBe('');

    // Demote cleanly back to CSS mode when FX are removed
    ref.setFill({ color: '#10b981', shimmer: null });
    expect(ref.getShapeMode()).toBe('css');
    expect(el.querySelector('.fw-shape__svg').style.display).toBe('none');
    expect(el.style.background).toBeTruthy();

    // Swap shape type in-place via setShape({ type }) keeping same <button> node & listeners
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    ref.setShape({ type: 'hexagon' });
    expect(ref.getElement()).toBe(el);
    expect(ref.getShapeMode()).toBe('svg');
    expect(el.classList.contains('fw-btn--hexagon')).toBe(true);
    expect(el.querySelectorAll('.fw-shape__edge')).toHaveLength(6);

    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    ref.destroy();
  });

  it('broadcasts scalar stroke values and pads partial stroke arrays with theme defaults', () => {
    // Light theme default (#111111)
    const tri = UI.createButton('triangle', {
      content: 'Tri',
      dimensions: { width: 140, height: 110 },
      stroke: { colors: '#f43f5e', widths: 4 },
    });
    const triEdges = tri.querySelectorAll('.fw-shape__edge');
    expect(triEdges).toHaveLength(3);
    for (const edge of triEdges) {
      expect(edge.getAttribute('stroke')).toBe('#f43f5e');
      expect(edge.getAttribute('stroke-width')).toBe('4');
    }

    // Dark theme partial array padding (#ffffff)
    document.documentElement.setAttribute('data-theme', 'dark');
    const hex = UI.createButton('hexagon', {
      content: 'Hex',
      dimensions: { width: 170, height: 80 },
      stroke: { colors: ['#ef4444', '#22c55e'], widths: [3] },
    });
    const hexEdges = hex.querySelectorAll('.fw-shape__edge');
    expect(hexEdges).toHaveLength(6);
    expect(hexEdges[0].getAttribute('stroke')).toBe('#ef4444');
    expect(hexEdges[0].getAttribute('stroke-width')).toBe('3');
    expect(hexEdges[1].getAttribute('stroke')).toBe('#22c55e');
    expect(hexEdges[1].getAttribute('stroke-width')).toBe('2');
    expect(hexEdges[5].getAttribute('stroke')).toBe('#ffffff');
    expect(hexEdges[5].getAttribute('stroke-width')).toBe('2');
  });

  it('enforces 1:1 aspect ratio on Circle, Square, Star and applies getSafePadding()', () => {
    const circle = UI.createButton('circle', {
      content: 'Go',
      dimensions: { width: 100, height: 'auto' },
      fill: '#ec4899',
    });
    expect(circle.style.width).toBe('100px');
    expect(circle.style.height).toBe('100px');
    const circleContent = circle.querySelector('.fw-btn__content');
    expect(circleContent.style.paddingTop).toBe('16px');
    expect(circleContent.style.paddingRight).toBe('16px');
    expect(circleContent.style.paddingBottom).toBe('16px');
    expect(circleContent.style.paddingLeft).toBe('16px');

    const star = UI.createButton('star', {
      content: 'Star',
      dimensions: { width: 'auto', height: 90 },
      fill: '#f59e0b',
    });
    expect(star.style.width).toBe('90px');
    expect(star.style.height).toBe('90px');
    expect(star.querySelectorAll('.fw-shape__edge')).toHaveLength(10);
  });

  it('cleans up shape DOM nodes and event listeners on destroy()', () => {
    const onClick = vi.fn();
    const ref = UI.createButton('octagon', {
      content: 'Stop',
      reference: false,
      events: { click: onClick },
    });
    const el = ref.getElement();
    expect(el.querySelector('.fw-shape__svg')).toBeTruthy();

    ref.destroy();
    expect(el.querySelector('.fw-shape__svg')).toBeNull();
    el.click();
    expect(onClick).not.toHaveBeenCalled();

    // Base Shape class sanity check
    expect(Shape.shapeName).toBe('shape');
  });
});
