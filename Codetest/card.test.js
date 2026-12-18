// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';
import { ShapeRegistry } from '../Components/Shapes/ShapeRegistry.js';

describe('Card Component, 5 Figma Design Shapes, 5-Point Slots, Nesting & Button Parity', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  it('registers all 5 Figma Design shapes in ShapeRegistry and creates Cards for each', () => {
    const cardShapes = ['paper', 'oil', '3dsquare', 'cloud', 'halfbox'];
    const registered = UI.getShapes();
    for (const name of cardShapes) {
      expect(registered).toContain(name);
      const card = UI.createCard(name, {
        content: `Shape: ${name}`,
        dimensions: { width: 240, height: 160 },
      });
      expect(card).toBeInstanceOf(HTMLElement);
      expect(card.tagName).toBe('DIV');
      expect(card.classList.contains('fw-card')).toBe(true);
      expect(card.classList.contains(`fw-card--${name}`)).toBe(true);
      expect(document.body.contains(card)).toBe(true);
    }

    // Verify specific geometry traits: halfbox has 3 open-top edges, 3d-square has bevelPath
    const HalfboxClass = ShapeRegistry.get('halfbox');
    const halfGeom = new HalfboxClass().buildGeometry(200, 120);
    expect(halfGeom.edges).toHaveLength(3);

    const ThreeDClass = ShapeRegistry.get('3dsquare');
    const threeDGeom = new ThreeDClass().buildGeometry(200, 120);
    expect(threeDGeom.edges).toHaveLength(4);
    expect(typeof threeDGeom.bevelPath).toBe('string');
    expect(threeDGeom.bevelPath.length).toBeGreaterThan(0);
  });

  it('does not render a visible border when stroke is omitted (black border is invisible boundary only)', () => {
    const card = UI.createCard('rectangle', {
      content: 'Boundary Check',
      dimensions: { width: 220, height: 140 },
      fill: '#6d2d2d',
    });
    expect(card.style.border).toBe('');
    expect(card.style.borderWidth).toBe('');
  });

  it('preserves full Button interaction & attribute API with live setters', () => {
    const ref = UI.createCard('paper', {
      content: 'Initial',
      icon: '★',
      badge: 3,
      toggle: true,
      pressed: false,
      dimensions: { width: 240, height: 160 },
      fill: '#1e293b',
      stroke: { colors: ['#ef4444'], widths: 2 },
      shadow: '0 8px 20px rgba(0,0,0,0.3)',
      typography: { fontSize: 16, color: '#ffffff' },
      behaviour: { ripple: true, tilt3d: true, hoverPull: true, clickPress: true },
      reference: false,
    });

    const el = ref.getElement();
    expect(el.getAttribute('role')).toBe('button');
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.getAttribute('aria-pressed')).toBe('false');
    expect(el.style.fontSize).toBe('16px');

    el.click();
    expect(el.getAttribute('aria-pressed')).toBe('true');
    expect(el.classList.contains('fw-card--selected')).toBe(true);

    // Keyboard Enter/Space activation
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(el.getAttribute('aria-pressed')).toBe('false');

    // Live setters
    ref.setText('Updated Card');
    expect(el.textContent).toContain('Updated Card');

    ref.setLoading(true);
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.getAttribute('aria-disabled')).toBe('true');
    expect(el.getAttribute('tabindex')).toBe('-1');

    ref.setLoading(false);
    ref.setDisabled(true);
    expect(el.getAttribute('aria-disabled')).toBe('true');

    ref.setShape('cloud');
    expect(el.classList.contains('fw-card--cloud')).toBe(true);

    ref.setFill('#2563eb');
    ref.setStroke({ colors: '#38bdf8', widths: 3 });
    ref.setDimensions({ width: 300, height: 200 });
    expect(el.style.width).toBe('300px');
    expect(el.style.height).toBe('200px');

    ref.destroy();
    expect(el.getAttribute('role')).toBe('button');
  });

  it('supports 5-point slot placement (top, left, center, right, bottom) and layout directions', () => {
    const ref = UI.createCard('rectangle', {
      dimensions: { width: 360, height: 260 },
      fill: '#6d2d2d',
      layout: { direction: 'ballot', gap: 12 },
      slot: {
        top: 'Some random Text',
        left: { shape: 'rectangle', dimensions: { width: 30, height: 80 }, fill: '#2bc6e5' },
        center: { shape: 'oval', dimensions: { width: 80, height: 60 }, fill: '#d9d9d9' },
        right: { shape: 'rectangle', dimensions: { width: 24, height: 80 }, fill: '#4b0d0d' },
        bottom: 'Footer position',
      },
      reference: false,
    });

    const el = ref.getElement();
    expect(el.classList.contains('fw-card--layout-ballot')).toBe(true);
    expect(el.querySelector('[data-slot="top"]')?.textContent).toContain('Some random Text');
    expect(el.querySelector('[data-slot="bottom"]')?.textContent).toContain('Footer position');
    expect(el.querySelector('[data-slot="left"] .fw-shape-box--rectangle')).not.toBeNull();
    expect(el.querySelector('[data-slot="center"] .fw-shape-box--oval')).not.toBeNull();
    expect(el.querySelector('[data-slot="right"] .fw-shape-box--rectangle')).not.toBeNull();

    ref.setLayout({ direction: 'left-right', gap: 16 });
    expect(el.classList.contains('fw-card--layout-left-right')).toBe(true);
    expect(el.querySelector('.fw-card__content')?.style.gap).toBe('16px');
  });

  it('supports Card-in-Card ("card"/"mega" preset) and cascades global behaviour with per-child override', () => {
    const outerRef = UI.createCard('card', {
      dimensions: { width: 420, height: 320 },
      fill: '#334155',
      behaviour: { hoverPull: true, clickPress: false, ripple: true },
      content: [
        {
          component: 'card',
          variant: 'oil',
          dimensions: { width: 160, height: 100 },
          fill: '#0ea5e9',
          content: 'Inherits Behaviour',
        },
        {
          component: 'card',
          variant: 'halfbox',
          dimensions: { width: 160, height: 100 },
          fill: '#10b981',
          behaviour: { clickPress: true },
          content: 'Overrides Behaviour',
        },
      ],
      reference: false,
    });

    const el = outerRef.getElement();
    const nestedCards = el.querySelectorAll('.fw-card');
    expect(nestedCards.length).toBe(2);
    expect(nestedCards[0].classList.contains('fw-card--oil')).toBe(true);
    expect(nestedCards[1].classList.contains('fw-card--halfbox')).toBe(true);

    outerRef.destroy();
    expect(nestedCards.length).toBe(2);
  });

  it('supports nested native HTML elements and custom components without hijacking nested clicks', () => {
    const cardClickSpy = vi.fn();
    const innerBtnSpy = vi.fn();

    const innerBtn = UI.createButton('pill', {
      content: 'Nested Action',
      events: { click: innerBtnSpy },
    });

    const nativeInput = document.createElement('input');
    nativeInput.type = 'text';
    nativeInput.placeholder = 'Type here';

    const card = UI.createCard('cloud', {
      toggle: true,
      events: { click: cardClickSpy },
      dimensions: { width: 340, height: 220 },
      slot: {
        top: 'Cloud Card',
        center: [innerBtn, nativeInput],
      },
    });

    expect(card.contains(innerBtn)).toBe(true);
    expect(card.contains(nativeInput)).toBe(true);

    // Clicking nested button fires nested button handler, NOT parent card toggle
    innerBtn.click();
    expect(innerBtnSpy).toHaveBeenCalledTimes(1);
    expect(card.getAttribute('aria-pressed')).toBe('false');

    // Clicking the card itself toggles aria-pressed
    card.click();
    expect(cardClickSpy).toHaveBeenCalledTimes(1);
    expect(card.getAttribute('aria-pressed')).toBe('true');
  });

  it('supports all regular shapes, HTML attributes, initial identifiers, reference modes, and opt-in hover/press (bool or string)', () => {
    const regularShapes = [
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
    for (const shape of regularShapes) {
      const el = UI.createCard(shape, { content: shape });
      expect(el).toBeInstanceOf(HTMLElement);
      expect(el.classList.contains(`fw-card--${shape}`)).toBe(true);
    }

    // HTML attributes, initial identifiers, and reference: false
    const ref = UI.createCard('rectangle', {
      ariaLabel: 'Profile Card',
      className: 'custom-card',
      identifiers: { id: 'card-1', className: 'id-card', name: 'profileCard' },
      css: { opacity: '0.95' },
      content: 'Identifiers & Attrs',
      reference: false,
    });
    const el = ref.getElement();
    expect(el.id).toBe('card-1');
    expect(el.getAttribute('name')).toBe('profileCard');
    expect(el.getAttribute('aria-label')).toBe('Profile Card');
    expect(el.classList.contains('custom-card')).toBe(true);
    expect(el.classList.contains('id-card')).toBe(true);
    expect(el.style.opacity).toBe('0.95');
    expect(ref.getIdentifiers()).toEqual({ id: 'card-1', className: 'id-card', name: 'profileCard' });

    // Default Card has hoverPull & clickPress OFF (no transform on click)
    el.click();
    expect(el.style.transform).toBe('');

    // Enabling via string animation names turns hoverPull & clickPress ON
    ref.setBehaviour({ hoverPull: 'lift', clickPress: 'bounce' });
    el.click();
    expect(el.style.transform).toContain('scale(');

    // mobileOptimize: true disables hoverPull/tilt3d on mousemove while keeping clickPress
    el.style.transform = '';
    ref.setBehaviour({ hoverPull: true, tilt3d: true, mobileOptimize: true });
    el.dispatchEvent(new MouseEvent('mousemove', { clientX: 10, clientY: 10, bubbles: true }));
    expect(el.style.transform).toBe('');
  });
});
