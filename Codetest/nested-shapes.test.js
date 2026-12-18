// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, Identifiers } from '../UI.js';
import { Gateway } from '../Components/Core/Gateway.js';
import { BaseComponent } from '../Components/Core/BaseComponent.js';

describe('Recursive Nested Shapes, Nested Content Pipeline & Rules Compliance', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Identifiers._registry.clear();
  });

  it('mounts a circle shape inside a rectangle button on a non-interactive <span> with no 44px floor', () => {
    const btn = UI.createButton('rectangle', {
      dimensions: { width: 160, height: 64 },
      fill: '#1e293b',
      stroke: { colors: '#64748b', widths: 2 },
      content: {
        shape: 'circle',
        dimensions: { width: 28, height: 28 },
        fill: '#22c55e',
        stroke: { colors: '#bbf7d0', widths: 2 },
        content: 'OK',
      },
    });

    expect(btn).toBeInstanceOf(HTMLButtonElement);
    // Nested Elements Rule: never nest <button> inside <button>
    expect(btn.querySelectorAll('button')).toHaveLength(0);

    const innerCircle = btn.querySelector('.fw-shape-box--circle');
    expect(innerCircle).toBeTruthy();
    expect(innerCircle.tagName).toBe('SPAN');
    expect(innerCircle.classList.contains('fw-shape-box--nested')).toBe(true);
    // No 44px touch-target floor on inner decorative shapes
    expect(innerCircle.style.width).toBe('28px');
    expect(innerCircle.style.height).toBe('28px');
    // CSS-mode fast path applies cleanly on simple inner circle
    expect(innerCircle.classList.contains('fw-shape--css')).toBe(true);
    expect(innerCircle.querySelector('svg')).toBeNull();
    expect(innerCircle.querySelector('.fw-content-text').textContent).toBe('OK');
  });

  it('supports multi-level shape -> shape -> shape -> Text nesting with safe padding & parent clamping', () => {
    const btn = UI.createButton('rectangle', {
      dimensions: { width: 200, height: 90 },
      fill: '#0f172a',
      stroke: { colors: ['#38bdf8', '#818cf8'], widths: 2 },
      content: {
        shape: 'circle',
        // Asks for 120x120, but rectangle safe box is (200-40) x (90-20) = 160 x 70 -> clamps 1:1 to 70x70
        dimensions: { width: 120, height: 120 },
        fill: {
          stops: [
            { offset: '0%', color: '#ec4899' },
            { offset: '100%', color: '#8b5cf6' },
          ],
        },
        stroke: { colors: ['#fbcfe8', '#ffffff', '#ddd6fe', '#ffffff'], widths: 2 },
        content: {
          shape: { type: 'star', points: 5, innerRatio: 0.45 },
          // Auto-sized inner star fits inside circle's safe inner box (70 - 24 = 46)
          fill: '#facc15',
          stroke: { colors: '#fef08a', widths: 1.5 },
          content: {
            variant: 'glow',
            content: '★',
            fill: '#0f172a',
          },
        },
      },
    });

    expect(btn).toBeInstanceOf(HTMLButtonElement);
    expect(btn.querySelectorAll('button')).toHaveLength(0);

    const circleBox = btn.querySelector('.fw-shape-box--circle');
    const starBox = circleBox.querySelector('.fw-shape-box--star');
    const glowText = starBox.querySelector('.fw-text--glow');

    expect(circleBox).toBeTruthy();
    expect(starBox).toBeTruthy();
    expect(glowText).toBeTruthy();
    expect(glowText.textContent).toBe('★');

    // Outer circle clamped to parent's safe inner height (90 - 10 - 10 = 70)
    expect(circleBox.style.width).toBe('70px');
    expect(circleBox.style.height).toBe('70px');

    // Star clamped inside circle's safe inner box (70 - 12 - 12 = 46)
    expect(parseFloat(starBox.style.width)).toBeLessThanOrEqual(46);
    expect(parseFloat(starBox.style.height)).toBeLessThanOrEqual(46);
    // Star enforces 1:1 aspect ratio
    expect(starBox.style.width).toBe(starBox.style.height);

    // Safe padding applied to inner shape content wraps
    const circleContent = circleBox.querySelector(':scope > .fw-shape-box__content');
    expect(circleContent.style.paddingTop).toBe('12px');
  });

  it('renders per-segment strokes, marchingAnts, glow, and unique SVG <defs> IDs on both parent and child', () => {
    const btn = UI.createButton('pizza', {
      dimensions: { width: 220, height: 110 },
      fill: {
        stops: [
          { offset: '0%', color: '#ef4444' },
          { offset: '100%', color: '#f97316' },
        ],
      },
      stroke: {
        colors: ['#fecaca', '#ffffff', '#fed7aa'],
        widths: [3, 2, 3],
        dashArray: ['6 3', '', '4 2'],
        marchingAnts: true,
        glow: '0 0 8px rgba(248, 113, 113, 0.7)',
      },
      content: {
        shape: 'hexagon',
        dimensions: { width: 64, height: 48 },
        fill: {
          stops: [
            { offset: '0%', color: '#1e293b' },
            { offset: '100%', color: '#334155' },
          ],
        },
        stroke: {
          colors: ['#38bdf8', '#a855f7', '#22c55e', '#facc15', '#f43f5e', '#e2e8f0'],
          widths: [2, 2.5, 2, 2.5, 2, 2.5],
          dashArray: '4 2',
          marchingAnts: true,
          glow: '0 0 4px #38bdf8',
        },
        content: 'HEX',
      },
    });

    const parentEdges = btn.querySelectorAll(':scope > .fw-shape__svg > .fw-shape__edge');
    expect(parentEdges).toHaveLength(3);
    expect(parentEdges[0].getAttribute('stroke')).toBe('#fecaca');
    expect(parentEdges[1].getAttribute('stroke')).toBe('#ffffff');
    expect(parentEdges[2].getAttribute('stroke')).toBe('#fed7aa');

    const hexBox = btn.querySelector('.fw-shape-box--hexagon');
    expect(hexBox.classList.contains('fw-shape--svg')).toBe(true);
    expect(hexBox.classList.contains('fw-shape--marching-ants')).toBe(true);

    const childEdges = hexBox.querySelectorAll(':scope > .fw-shape__svg > .fw-shape__edge');
    expect(childEdges).toHaveLength(6);
    expect(childEdges[0].getAttribute('stroke')).toBe('#38bdf8');
    expect(childEdges[1].getAttribute('stroke-width')).toBe('2.5');
    expect(childEdges[3].getAttribute('stroke')).toBe('#facc15');
    expect(childEdges[0].getAttribute('stroke-dasharray')).toBe('4 2');

    // Every SVG <defs> ID across parent and child must be globally unique
    const ids = Array.from(btn.querySelectorAll('defs [id]')).map((n) => n.id);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('supports array children, DOM Nodes, and UI.createText() refs inside content', () => {
    const extText = UI.createText('gradient', {
      content: 'Launch',
      reference: false,
      fill: { stops: ['#fde047', '#38bdf8'] },
    });
    const dotNode = document.createElement('span');
    dotNode.className = 'custom-dot';
    dotNode.textContent = '•';

    const btn = UI.createButton('rectangle', {
      dimensions: { width: 'auto', height: 'auto' },
      fill: '#0f172a',
      content: [
        {
          shape: 'circle',
          dimensions: { width: 24, height: 24 },
          fill: '#22c55e',
          content: '1',
        },
        dotNode,
        extText,
      ],
    });

    expect(btn).toBeInstanceOf(HTMLButtonElement);
    const group = btn.querySelector('.fw-content-group');
    expect(group).toBeTruthy();
    expect(group.querySelector('.fw-shape-box--circle')).toBeTruthy();
    expect(group.querySelector('.custom-dot').textContent).toBe('•');
    expect(group.querySelector('.fw-text--gradient').textContent).toBe('Launch');
  });

  it('enforces Nested Elements Rule and validates nested Shape configs via ErrorHandler', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Nested native <button> inside <button> is rejected
    const innerBtnNode = document.createElement('button');
    innerBtnNode.textContent = 'Illegal';
    expect(
      UI.createButton('rectangle', { content: innerBtnNode })
    ).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('Nested <button>'));

    // Nested UI.createButton() inside shape inside button is also rejected
    errSpy.mockClear();
    const otherBtn = UI.createButton('pill', { content: 'Inner' });
    expect(
      UI.createButton('rectangle', {
        content: { shape: 'circle', content: otherBtn },
      })
    ).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('Nested <button>'));

    // Unknown nested shape name is rejected cleanly
    errSpy.mockClear();
    expect(
      UI.createButton('rectangle', {
        content: { shape: 'nonexistent-shape' },
      })
    ).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown shape'));

    // Negative nested dimensions are rejected cleanly
    errSpy.mockClear();
    expect(
      UI.createButton('rectangle', {
        content: { shape: 'circle', dimensions: { width: -10 } },
      })
    ).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('dimensions.width'));

    errSpy.mockRestore();
  });

  it('automatically gives future BaseComponent subclasses recursive content & destroy() cleanup', () => {
    class Card extends BaseComponent {
      constructor(attributes = {}) {
        super(attributes, 'fw-card', 'div');
      }
    }

    const cardDef = Gateway.defineComponent('Card', {
      registry: new Map([['default', Card]]),
      schema: {
        content: ['string', 'object', 'array'],
        identifiers: ['object'],
        css: ['object', 'string'],
        reference: ['boolean'],
      },
      defaultVariant: 'default',
    });

    const cardRef = cardDef.create('default', {
      reference: false,
      identifiers: { id: 'main-card' },
      content: {
        shape: 'hexagon',
        dimensions: { width: 80, height: 64 },
        identifiers: { id: 'card-hex' },
        fill: '#4f46e5',
        stroke: { colors: ['#c7d2fe', '#818cf8'], widths: 2 },
        content: {
          variant: 'default',
          identifiers: { id: 'card-text' },
          content: 'PRO',
        },
      },
    });

    const cardEl = cardRef.getElement();
    expect(cardEl.tagName).toBe('DIV');
    expect(cardEl.querySelector('.fw-shape-box--hexagon')).toBeTruthy();
    expect(cardEl.querySelector('.fw-text').textContent).toBe('PRO');
    expect(Identifiers.get('main-card')).toBeTruthy();
    expect(Identifiers.get('card-hex')).toBeTruthy();
    expect(Identifiers.get('card-text')).toBeTruthy();

    cardRef.destroy();
    expect(cardEl.querySelector('.fw-shape-box')).toBeNull();
    expect(Identifiers.get('main-card')).toBeNull();
    expect(Identifiers.get('card-hex')).toBeNull();
    expect(Identifiers.get('card-text')).toBeNull();

    Gateway._components.delete('card');
  });

  it('supports live setContent() updates and recursive destroy() cleanup on ShapedButton', () => {
    const onClick = vi.fn();
    const ref = UI.createButton('rectangle', {
      reference: false,
      dimensions: { width: 180, height: 70 },
      identifiers: { id: 'outer-btn' },
      events: { click: onClick },
      content: {
        shape: 'circle',
        identifiers: { id: 'inner-circle-1' },
        dimensions: { width: 42, height: 42 },
        fill: '#ef4444',
        stroke: { colors: ['#fecaca', '#ffffff'], widths: 2 },
        content: { variant: 'default', identifiers: { id: 'inner-txt-1' }, content: '1' },
      },
    });

    const el = ref.getElement();
    expect(el.querySelector('.fw-shape-box--circle')).toBeTruthy();
    expect(Identifiers.get('inner-circle-1')).toBeTruthy();
    expect(Identifiers.get('inner-txt-1')).toBeTruthy();

    // Live replacement destroys previous nested shape & text cleanly
    ref.setContent({
      shape: 'star',
      identifiers: { id: 'inner-star-2' },
      dimensions: { width: 44, height: 44 },
      fill: '#f59e0b',
      content: { variant: 'default', identifiers: { id: 'inner-txt-2' }, content: '★' },
    });

    expect(el.querySelector('.fw-shape-box--circle')).toBeNull();
    expect(el.querySelector('.fw-shape-box--star')).toBeTruthy();
    expect(Identifiers.get('inner-circle-1')).toBeNull();
    expect(Identifiers.get('inner-txt-1')).toBeNull();
    expect(Identifiers.get('inner-star-2')).toBeTruthy();
    expect(Identifiers.get('inner-txt-2')).toBeTruthy();

    // Full recursive destroy cleans outer + inner identifiers, shapes, and listeners
    ref.destroy();
    expect(el.querySelector('.fw-shape__svg')).toBeNull();
    expect(el.querySelector('.fw-shape-box')).toBeNull();
    expect(Identifiers.get('outer-btn')).toBeNull();
    expect(Identifiers.get('inner-star-2')).toBeNull();
    expect(Identifiers.get('inner-txt-2')).toBeNull();

    el.click();
    expect(onClick).not.toHaveBeenCalled();
  });
});
