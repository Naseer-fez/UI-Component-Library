// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('UI.createButton("pizza", attributes)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  it('creates a default pizza button, auto-appends to body, and returns the real DOM element by default', () => {
    const el = UI.createButton('pizza');
    expect(el).toBeInstanceOf(HTMLButtonElement);
    expect(document.body.contains(el)).toBe(true);
    expect(el.tagName).toBe('BUTTON');
    expect(el.type).toBe('button');
    expect(el.className).toContain('fw-btn');
    expect(el.className).toContain('fw-btn--pizza');
    expect(el.querySelector('.fw-btn__label').textContent).toBe('Button');
    expect(el.querySelector('.fw-btn__svg')).toBeTruthy();
    expect(el.querySelectorAll('.fw-btn__edge')).toHaveLength(3);
  });

  it('normalizes aliases (text -> content, rotateContent -> rotateText, fill string, shadow string)', () => {
    const el = UI.createButton('pizza', {
      text: 'Alias Slice',
      fill: '#ef4444',
      shadow: '0 4px 12px rgba(0,0,0,0.4)',
      shape: { angle: 180, rotateContent: true },
    });
    expect(el).toBeInstanceOf(HTMLButtonElement);
    expect(el.querySelector('.fw-btn__label').textContent).toBe('Alias Slice');
    expect(el.querySelector('.fw-btn__fill').getAttribute('fill')).toBe('#ef4444');
    expect(el.querySelector('.fw-btn__svg').style.transform).toBe('rotate(180deg)');
    expect(el.querySelector('.fw-btn__content').style.transform).toBe('rotate(180deg)');
    expect(el.querySelector('.fw-btn__svg').style.filter).toContain('drop-shadow(');
  });

  it('renders 3-color & 3-width stroke segments, dashArray, marchingAnts, and theme fallback', () => {
    document.body.classList.add('dark');
    const el = UI.createButton('pizza', {
      content: 'Custom Stroke',
      dimensions: { width: 170, height: 76 },
      shape: { cornerRadius: [12, 6, 18], arcDepth: 0.25 },
      stroke: {
        colors: ['#f43f5e'],
        widths: [3, 0],
        dashArray: ['6 3', '', '4 2'],
        marchingAnts: true,
        glow: '0 0 8px #38bdf8',
      },
    });
    expect(el).toBeInstanceOf(HTMLButtonElement);
    expect(el.classList.contains('fw-btn--marching-ants')).toBe(true);
    expect(el.querySelector('.fw-btn__svg').style.filter).toContain('drop-shadow(');

    const edges = el.querySelectorAll('.fw-btn__edge');
    expect(edges[0].getAttribute('stroke')).toBe('#f43f5e');
    expect(edges[0].getAttribute('stroke-width')).toBe('3');
    expect(edges[0].getAttribute('stroke-dasharray')).toBe('6 3');
    expect(edges[0].getAttribute('vector-effect')).toBe('non-scaling-stroke');
    expect(edges[1].style.display).toBe('none');
    expect(edges[2].getAttribute('stroke')).toBe('#ffffff');
    expect(edges[2].getAttribute('stroke-width')).toBe('2');
    expect(edges[2].getAttribute('stroke-dasharray')).toBe('4 2');
  });

  it('supports radial gradient, pattern, shimmer, spotlight, bevel, and glass layer', () => {
    const el = UI.createButton('pizza', {
      content: 'Full FX',
      dimensions: { width: 180, height: 80 },
      fill: {
        type: 'radial',
        glass: true,
        pattern: { type: 'dots', color: 'rgba(255,255,255,0.25)', size: 8 },
        shimmer: { trigger: 'always' },
        spotlight: true,
        bevel: true,
        stops: [
          { offset: '0%', color: '#ec4899' },
          { offset: '100%', color: '#8b5cf6' },
        ],
      },
      shadow: '0 6px 18px rgba(236, 72, 153, 0.55)',
    });
    expect(el).toBeInstanceOf(HTMLButtonElement);
    const fillAttr = el.querySelector('.fw-btn__fill').getAttribute('fill');
    expect(fillAttr).toMatch(/^url\(#fw-pizza-rgrad-\d+\)$/);
    expect(el.querySelectorAll('radialGradient stop').length).toBeGreaterThanOrEqual(2);
    expect(el.querySelector('.fw-btn__glass').hidden).toBe(false);
    expect(el.querySelector('.fw-btn__pattern').style.display).toBe('');
    expect(el.querySelector('.fw-btn__shimmer-rect').style.display).toBe('');
    expect(el.classList.contains('fw-btn--shimmer-always')).toBe(true);
    expect(el.querySelector('.fw-btn__bevel').style.display).toBe('');
    expect(el.querySelector('.fw-btn__svg').getAttribute('viewBox')).toBe('-28 -28 236 136');
  });

  it('supports parent Button slots (icon, badge, loading, toggle/pressed) and state overrides when reference: false', () => {
    const ref = UI.createButton('pizza', {
      content: { text: 'Order', icon: '🍕', badge: '2' },
      reference: false,
      toggle: true,
      pressed: false,
      states: {
        selected: { fill: '#16a34a' },
      },
    });
    expect(ref).toBeTruthy();
    const el = ref.getElement();

    expect(el.querySelector('.fw-btn__icon').textContent).toBe('🍕');
    expect(el.querySelector('.fw-btn__badge').textContent).toBe('2');
    expect(el.getAttribute('aria-pressed')).toBe('false');

    // Toggle click selects button and applies states.selected
    el.click();
    expect(el.getAttribute('aria-pressed')).toBe('true');
    expect(el.classList.contains('fw-btn--selected')).toBe(true);
    expect(el.querySelector('.fw-btn__fill').getAttribute('fill')).toBe('#16a34a');

    // Loading state disables button and shows spinner
    ref.setLoading(true);
    expect(el.disabled).toBe(true);
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('.fw-btn__spinner').hidden).toBe(false);
  });

  it('updates SVG attributes in place via live setters without recreating DOM nodes', () => {
    const ref = UI.createButton('pizza', { content: 'Live', reference: false });
    const el = ref.getElement();
    const originalSvg = el.querySelector('.fw-btn__svg');
    const originalFillPath = el.querySelector('.fw-btn__fill');

    ref.setFill('#10b981');
    ref.setStroke({ colors: ['#f59e0b', '#3b82f6'], widths: [4, 2, 1] });
    ref.setShape({ cornerRadius: 4, angle: 90, rotateText: false });
    ref.setDimensions({ width: 200, height: 90 });
    ref.setShadow('0 2px 8px rgba(0,0,0,0.5)');
    ref.setText('Updated');
    ref.setClass('my-custom-btn');
    ref.setBadge('NEW');

    expect(el.querySelector('.fw-btn__svg')).toBe(originalSvg);
    expect(el.querySelector('.fw-btn__fill')).toBe(originalFillPath);
    expect(originalFillPath.getAttribute('fill')).toBe('#10b981');
    expect(el.style.width).toBe('200px');
    expect(el.style.height).toBe('90px');
    expect(el.querySelector('.fw-btn__label').textContent).toBe('Updated');
    expect(el.querySelector('.fw-btn__badge').textContent).toBe('NEW');
    expect(ref.getClass()).toContain('fw-btn fw-btn--pizza');
    expect(ref.getClass()).toContain('my-custom-btn');
    expect(el.querySelector('.fw-btn__content').style.transform).toBe('');
  });

  it('prevents XSS via textContent and guards disabled event handlers', () => {
    const onClick = vi.fn();
    const el = UI.createButton('pizza', {
      content: '<img src=x onerror=alert(1)>',
      disabled: true,
      events: { click: onClick },
    });
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.fw-btn__label').textContent).toBe('<img src=x onerror=alert(1)>');
    el.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('cleans up listeners and timers on destroy()', () => {
    const onClick = vi.fn();
    const ref = UI.createButton('pizza', {
      content: 'Destroyable',
      reference: false,
      events: { click: onClick },
    });
    const el = ref.getElement();
    ref.destroy();
    el.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('logs ErrorHandler failures and returns null for invalid variantType or attributes', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const badVariant = UI.createButton('nonexistent-shape');
    expect(badVariant).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('UIFramework:UI.createButton'));

    errSpy.mockClear();
    const badAttrs = UI.createButton('pizza', 'not-an-object');
    expect(badAttrs).toBeNull();
    expect(errSpy).toHaveBeenCalled();

    errSpy.mockClear();
    const badStroke = UI.createButton('pizza', { stroke: { colors: 123 } });
    expect(badStroke).toBeNull();
    expect(errSpy).toHaveBeenCalled();

    errSpy.mockClear();
    const badWidth = UI.createButton('pizza', { dimensions: { width: -50 } });
    expect(badWidth).toBeNull();
    expect(errSpy).toHaveBeenCalled();

    errSpy.mockRestore();
  });
});
