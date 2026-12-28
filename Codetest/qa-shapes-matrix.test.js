// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { UI, Shape, ShapeRegistry, StrokeRegistry, Identifiers } from '../UI.js';
import { Gateway } from '../Components/Core/Gateway.js';
import { ShapedButton } from '../Components/Button/ShapedButton.js';

const ALL_16_SHAPES = [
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

const ALL_10_STROKES = [
  'solid',
  'double',
  'zigzag',
  'circlezig',
  'shape',
  'brush',
  'spaghetti',
  'vapour',
  'oil',
  'gapfill',
];

const EXPECTED_SHAPED_WIDGETS = [
  'button',
  'card',
  'table',
  'input',
  'textarea',
  'select',
  'checkbox',
  'radio',
  'link',
  'image',
  'list',
  'dialog',
  'accordion',
  'video',
  'audio',
  'canvas',
  'progress',
  'meter',
  'nav',
  'header',
  'main',
  'section',
  'footer',
];

const NEUTRAL_SURFACE_WIDGETS = [
  'input',
  'textarea',
  'select',
  'checkbox',
  'radio',
  'table',
  'card',
  'dialog',
];

function createAttrsForWidget(widgetName, extra = {}) {
  const base = { reference: false, ...extra };
  switch (widgetName) {
    case 'button':
      return { content: 'Btn', ...base };
    case 'card':
      return { content: 'Card', ...base };
    case 'table':
      return { columns: ['Col'], rows: [['Val']], ...base };
    case 'input':
      return { placeholder: 'Enter', ...base };
    case 'textarea':
      return { placeholder: 'Notes', ...base };
    case 'select':
      return { options: ['One', 'Two'], ...base };
    case 'checkbox':
      return { label: 'Check', ...base };
    case 'radio':
      return { label: 'Radio', name: `r-${Math.random().toString(36).slice(2, 7)}`, ...base };
    case 'link':
      return { content: 'Go', href: '#go', ...base };
    case 'image':
      return { src: 'sample.png', alt: 'Sample', ...base };
    case 'list':
      return { items: ['Item 1'], ...base };
    case 'dialog':
      return { content: 'Dialog body', ...base };
    case 'accordion':
      return { summary: 'Toggle', content: 'Body', ...base };
    case 'video':
      return { src: 'clip.mp4', ...base };
    case 'audio':
      return { src: 'tone.mp3', ...base };
    case 'canvas':
      return { dimensions: { width: 120, height: 60 }, ...base };
    case 'progress':
      return { value: 40, max: 100, ...base };
    case 'meter':
      return { value: 0.5, min: 0, max: 1, ...base };
    case 'nav':
    case 'header':
    case 'main':
    case 'section':
    case 'footer':
      return { content: widgetName, ...base };
    default:
      return base;
  }
}

function createWidget(widgetName, shapeName, extra = {}) {
  const entry = Gateway._components.get(widgetName);
  if (!entry) throw new Error(`Unknown Gateway component "${widgetName}"`);
  return UI[entry.createMethod](shapeName, createAttrsForWidget(widgetName, extra));
}

function normalizeColor(c) {
  if (!c) return '';
  const el = document.createElement('div');
  el.style.color = c;
  return el.style.color || c.trim().toLowerCase();
}

function readSurfaceColors(el) {
  if (el.classList.contains('fw-shape--css')) {
    return {
      mode: 'css',
      fill: normalizeColor(el.style.backgroundColor || el.style.background),
      stroke: normalizeColor(el.style.borderColor),
      strokeWidth: parseFloat(el.style.borderTopWidth || el.style.borderWidth) || 0,
    };
  }
  const fillPath = el.querySelector(':scope > .fw-shape__svg .fw-shape__fill');
  const firstEdge = el.querySelector(':scope > .fw-shape__svg .fw-shape__edge');
  return {
    mode: 'svg',
    fill: normalizeColor(fillPath?.getAttribute('fill') || ''),
    stroke: normalizeColor(firstEdge?.getAttribute('stroke') || ''),
    strokeWidth: parseFloat(firstEdge?.getAttribute('stroke-width')) || 0,
  };
}

function resetTheme() {
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.classList.remove('dark', 'light');
  document.body.removeAttribute('data-theme');
  document.body.classList.remove('dark', 'light');
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

describe('QA Matrix 2: Shapes, Strokes, Fills, Interaction States, Safe Padding & Live Theme Switching', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Identifiers._registry.clear();
    resetTheme();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    resetTheme();
    vi.restoreAllMocks();
  });

  describe('1. All shape-enabled widgets × all 16 shapes', () => {
    it('inspects Gateway definitions and verifies all 23 shape-enabled widgets & all 16 registered shapes', () => {
      const registeredShapes = UI.getShapes();
      for (const s of ALL_16_SHAPES) {
        expect(registeredShapes).toContain(s);
      }

      const shapeEnabled = [];
      for (const [name, entry] of Gateway._components.entries()) {
        if (entry.shapePolicy) {
          shapeEnabled.push(name);
          expect(typeof entry.shapePolicy.shapeComponentClass).toBe('function');
          expect(entry.shapePolicy.allowedShapes).toBeDefined();
        }
      }
      expect(shapeEnabled.sort()).toEqual([...EXPECTED_SHAPED_WIDGETS].sort());
    });

    it.each(EXPECTED_SHAPED_WIDGETS)(
      'renders all 16 shapes cleanly on %s without errors',
      (widgetName) => {
        const entry = Gateway._components.get(widgetName);
        const allowedShapes = entry.shapePolicy.allowedShapes;

        for (const shapeName of ALL_16_SHAPES) {
          const isAllowed = ShapeRegistry.isAllowed(shapeName, allowedShapes);
          expect(isAllowed).toBe(true);

          const ref = createWidget(widgetName, shapeName, {
            dimensions: { width: 180, height: 80 },
          });
          expect(ref).not.toBeNull();
          const el = ref.getElement();
          expect(el).toBeInstanceOf(HTMLElement);
          expect(el.classList.contains('fw-shape--css') || el.classList.contains('fw-shape--svg')).toBe(true);

          if (el.classList.contains('fw-shape--svg')) {
            const svg = el.querySelector(':scope > .fw-shape__svg');
            expect(svg).not.toBeNull();
            const fillD = svg.querySelector('.fw-shape__fill')?.getAttribute('d') || '';
            expect(fillD).toBeTruthy();
            expect(fillD).not.toContain('NaN');
            expect(fillD).not.toContain('undefined');
            const edges = svg.querySelectorAll('.fw-shape__edge');
            expect(edges.length).toBeGreaterThan(0);
          }

          ref.destroy();
          expect(el.querySelector(':scope > .fw-shape__svg')).toBeNull();
        }
      }
    );

    it('rejects explicitly disallowed (widget, shape) pairs gracefully via ErrorHandler without throwing or corrupting DOM', () => {
      const restrictedDef = Gateway.defineComponent('RestrictedPanel', {
        schema: { content: ['string'], reference: ['boolean'] },
        allowedShapes: ['rectangle', 'pill'],
        shapeComponentClass: ShapedButton,
      });

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const okRef = restrictedDef.create('pill', { content: 'Allowed', reference: false });
        expect(okRef).not.toBeNull();
        okRef.destroy();

        const beforeCount = document.body.children.length;
        for (const disallowed of ['triangle', 'star', 'cloud', '3dsquare']) {
          const res = restrictedDef.create(disallowed, { content: 'Nope', reference: false });
          expect(res).toBeNull();
          expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('not allowed'));
          errSpy.mockClear();
        }
        expect(document.body.children.length).toBe(beforeCount);

        // Direct ShapedButton instantiation with restricted allowedShapes also fails cleanly in validateAndRender()
        const badBtn = new ShapedButton({ content: 'Blocked' }, 'hexagon', {
          allowedShapes: ['circle', 'square'],
        });
        const failObj = badBtn.validateAndRender();
        expect(failObj).toMatchObject({
          success: false,
          element: null,
          message: expect.stringContaining('not allowed'),
        });
        badBtn.destroy();

        // Unknown shape on standard widget fails cleanly via ErrorHandler
        const unknown = UI.createButton('nonexistent-shape', { content: 'X' });
        expect(unknown).toBeNull();
        expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown shape'));
      } finally {
        Gateway._components.delete('restrictedpanel');
      }
    });
  });

  describe('2. All 10 strokes × light & dark themes × omitted vs explicit widths & colors', () => {
    it('exposes all 10 stroke types in StrokeRegistry', () => {
      const strokes = UI.getStrokes();
      for (const s of ALL_10_STROKES) {
        expect(strokes).toContain(s);
        expect(StrokeRegistry.has(s)).toBe(true);
      }
    });

    it.each(ALL_10_STROKES)(
      'renders %s stroke cleanly across light & dark themes with omitted and explicit colors/widths',
      (strokeType) => {
        for (const theme of ['light', 'dark']) {
          resetTheme();
          if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

          const expectedDefaultBtnColor = theme === 'dark' ? '#ffffff' : '#111111';
          const expectedNeutralColor = theme === 'dark' ? '#334155' : '#cbd5e1';

          // Omitted colors & widths on Button (hexagon = SVG mode for all 10 strokes)
          const btnOmitted = UI.createButton('hexagon', {
            content: strokeType,
            dimensions: { width: 160, height: 70 },
            stroke: { type: strokeType },
            reference: false,
          });
          expect(btnOmitted).not.toBeNull();
          const btnOmittedEl = btnOmitted.getElement();
          expect(btnOmittedEl.classList.contains('fw-shape--svg')).toBe(true);

          if (strokeType === 'solid') {
            const edges = btnOmittedEl.querySelectorAll('.fw-shape__edge');
            expect(edges).toHaveLength(6);
            expect(normalizeColor(edges[0].getAttribute('stroke'))).toBe(
              normalizeColor(expectedDefaultBtnColor)
            );
            expect(edges[0].getAttribute('stroke-width')).toBe('2');
          } else {
            const group = btnOmittedEl.querySelector('.fw-shape__stroke-edge--0');
            expect(group).not.toBeNull();
            expect(group.style.display).not.toBe('none');
            expect(group.children.length).toBeGreaterThan(0);
            const child = group.children[0];
            const paint = child.getAttribute('stroke') || child.getAttribute('fill');
            expect(normalizeColor(paint)).toBe(normalizeColor(expectedDefaultBtnColor));
          }
          btnOmitted.destroy();

          // Omitted colors & widths on neutral Input (hexagon)
          const inputOmitted = UI.createInput('hexagon', {
            placeholder: strokeType,
            dimensions: { width: 180, height: 60 },
            stroke: { type: strokeType },
            reference: false,
          });
          const inputEl = inputOmitted.getElement();
          if (strokeType === 'solid') {
            const edge = inputEl.querySelector('.fw-shape__edge');
            expect(normalizeColor(edge.getAttribute('stroke'))).toBe(
              normalizeColor(expectedNeutralColor)
            );
            expect(edge.getAttribute('stroke-width')).toBe('1');
          } else {
            const group = inputEl.querySelector('.fw-shape__stroke-edge--0');
            expect(group.children.length).toBeGreaterThan(0);
            const child = group.children[0];
            const paint = child.getAttribute('stroke') || child.getAttribute('fill');
            expect(normalizeColor(paint)).toBe(normalizeColor(expectedNeutralColor));
          }
          inputOmitted.destroy();

          // Explicit colors & widths
          const explicitColor = '#ec4899';
          const explicitWidth = 5;
          const btnExplicit = UI.createButton('rectangle', {
            content: strokeType,
            dimensions: { width: 160, height: 60 },
            stroke: { type: strokeType, colors: explicitColor, widths: explicitWidth },
            reference: false,
          });
          const expEl = btnExplicit.getElement();
          if (strokeType === 'solid') {
            expect(expEl.classList.contains('fw-shape--css')).toBe(true);
            expect(normalizeColor(expEl.style.borderColor)).toBe(normalizeColor(explicitColor));
            expect(expEl.style.borderWidth).toBe('5px');
          } else {
            expect(expEl.classList.contains('fw-shape--svg')).toBe(true);
            const group = expEl.querySelector('.fw-shape__stroke-edge--0');
            expect(group.children.length).toBeGreaterThan(0);
            const child = group.children[0];
            const paint = child.getAttribute('stroke') || child.getAttribute('fill');
            expect(normalizeColor(paint)).toBe(normalizeColor(explicitColor));
            if (child.tagName.toLowerCase() === 'path' && child.getAttribute('stroke-width')) {
              const sw = parseFloat(child.getAttribute('stroke-width'));
              expect(sw).toBeGreaterThan(0);
            }
          }
          btnExplicit.destroy();
        }
      }
    );
  });

  describe('3. Fill Matrix (omitted light/dark, Button #2563eb, hex/rgb/gradient, glass)', () => {
    it.each(NEUTRAL_SURFACE_WIDGETS)(
      'omitted fill on %s uses #ffffff/#cbd5e1 in light mode and #1e293b/#334155 in dark mode',
      (widgetName) => {
        for (const shapeName of ['rectangle', 'hexagon']) {
          resetTheme();
          const lightRef = createWidget(widgetName, shapeName, {
            dimensions: { width: 200, height: 70 },
          });
          const lightColors = readSurfaceColors(lightRef.getElement());
          expect(lightColors.fill).toBe(normalizeColor('#ffffff'));
          expect(lightColors.stroke).toBe(normalizeColor('#cbd5e1'));
          lightRef.destroy();

          document.documentElement.setAttribute('data-theme', 'dark');
          const darkRef = createWidget(widgetName, shapeName, {
            dimensions: { width: 200, height: 70 },
          });
          const darkColors = readSurfaceColors(darkRef.getElement());
          expect(darkColors.fill).toBe(normalizeColor('#1e293b'));
          expect(darkColors.stroke).toBe(normalizeColor('#334155'));
          darkRef.destroy();
        }
      }
    );

    it('Button keeps #2563eb when fill is omitted in both light and dark themes', () => {
      for (const shapeName of ['rectangle', 'hexagon']) {
        resetTheme();
        const lightBtn = UI.createButton(shapeName, {
          content: 'Save',
          dimensions: { width: 140, height: 50 },
          reference: false,
        });
        expect(readSurfaceColors(lightBtn.getElement()).fill).toBe(normalizeColor('#2563eb'));
        lightBtn.destroy();

        document.documentElement.setAttribute('data-theme', 'dark');
        const darkBtn = UI.createButton(shapeName, {
          content: 'Save',
          dimensions: { width: 140, height: 50 },
          reference: false,
        });
        expect(readSurfaceColors(darkBtn.getElement()).fill).toBe(normalizeColor('#2563eb'));
        darkBtn.destroy();
      }
    });

    it('supports explicit hex, rgb(...), gradient objects, CSS linear-gradient(...) strings, and glass: true', () => {
      // Explicit hex
      const hexCard = UI.createCard('rectangle', {
        content: 'Hex',
        fill: '#10b981',
        dimensions: { width: 160, height: 64 },
        reference: false,
      });
      expect(readSurfaceColors(hexCard.getElement()).fill).toBe(normalizeColor('#10b981'));
      hexCard.destroy();

      // Explicit rgb(...)
      const rgbBtn = UI.createButton('hexagon', {
        content: 'RGB',
        fill: 'rgb(245, 158, 11)',
        dimensions: { width: 140, height: 64 },
        reference: false,
      });
      expect(readSurfaceColors(rgbBtn.getElement()).fill).toBe(normalizeColor('rgb(245, 158, 11)'));
      rgbBtn.destroy();

      // Gradient object with { offset, color } stops
      const gradObjBtn = UI.createButton('rectangle', {
        content: 'GradObj',
        fill: {
          type: 'linear',
          angle: 90,
          stops: [
            { offset: '0%', color: '#38bdf8' },
            { offset: '100%', color: '#ec4899' },
          ],
        },
        dimensions: { width: 160, height: 60 },
        reference: false,
      });
      const gradObjEl = gradObjBtn.getElement();
      expect(gradObjEl.classList.contains('fw-shape--svg')).toBe(true);
      const fillAttr = gradObjEl.querySelector('.fw-shape__fill').getAttribute('fill');
      expect(fillAttr).toMatch(/^url\(#/);
      const stops = gradObjEl.querySelectorAll('linearGradient stop');
      expect(stops.length).toBeGreaterThanOrEqual(2);
      expect(stops[0].getAttribute('stop-color')).toBe('#38bdf8');
      expect(stops[1].getAttribute('stop-color')).toBe('#ec4899');
      gradObjBtn.destroy();

      // Gradient object with string stops (like GradientText)
      const gradStrStops = UI.createCard('oval', {
        content: 'StrStops',
        fill: { stops: ['#fde047', '#38bdf8'] },
        dimensions: { width: 160, height: 70 },
        reference: false,
      });
      const strStops = gradStrStops.getElement().querySelectorAll('linearGradient stop');
      expect(strStops[0].getAttribute('offset')).toBe('0%');
      expect(strStops[0].getAttribute('stop-color')).toBe('#fde047');
      expect(strStops[1].getAttribute('offset')).toBe('100%');
      expect(strStops[1].getAttribute('stop-color')).toBe('#38bdf8');
      gradStrStops.destroy();

      // Radial gradient object
      const radialCard = UI.createCard('circle', {
        content: 'Radial',
        fill: { type: 'radial', stops: [{ offset: '0%', color: '#f472b6' }, { offset: '100%', color: '#6366f1' }] },
        dimensions: { width: 120, height: 120 },
        reference: false,
      });
      const radialEl = radialCard.getElement();
      expect(radialEl.querySelector('.fw-shape__fill').getAttribute('fill')).toMatch(/^url\(#.*-rgrad-/);
      const rGradStops = radialEl.querySelectorAll('radialGradient[id*="-rgrad-"] stop');
      expect(rGradStops).toHaveLength(2);
      expect(rGradStops[0].getAttribute('stop-color')).toBe('#f472b6');
      expect(rGradStops[1].getAttribute('stop-color')).toBe('#6366f1');
      radialCard.destroy();

      // CSS linear-gradient(...) string on both CSS-mode (rectangle) and SVG-mode (hexagon)
      const cssGradCssMode = UI.createButton('rectangle', {
        content: 'CSSGrad',
        fill: 'linear-gradient(90deg, #ef4444, #3b82f6)',
        dimensions: { width: 160, height: 56 },
        reference: false,
      });
      expect(cssGradCssMode.getElement().style.background).toContain('linear-gradient');
      cssGradCssMode.destroy();

      const cssGradSvgMode = UI.createButton('hexagon', {
        content: 'SVGGrad',
        fill: 'linear-gradient(90deg, #ef4444, #3b82f6)',
        dimensions: { width: 160, height: 56 },
        reference: false,
      });
      const svgGradEl = cssGradSvgMode.getElement();
      expect(svgGradEl.querySelector('.fw-shape__fill').getAttribute('fill')).toMatch(/^url\(#/);
      const svgStops = svgGradEl.querySelectorAll('linearGradient stop');
      expect(svgStops[0].getAttribute('stop-color')).toBe('#ef4444');
      expect(svgStops[1].getAttribute('stop-color')).toBe('#3b82f6');
      cssGradSvgMode.destroy();

      // glass: true
      const glassCard = UI.createCard('rectangle', {
        content: 'Glass',
        fill: { glass: true },
        dimensions: { width: 180, height: 80 },
        reference: false,
      });
      const glassEl = glassCard.getElement().querySelector('.fw-shape__glass');
      expect(glassEl).not.toBeNull();
      expect(glassEl.hidden).toBe(false);
      expect(glassEl.style.clipPath).toContain('path(');
      glassCard.destroy();
    });
  });

  describe('4. All 6 Interaction States (hover, active, focus, disabled, invalid, selected) — individual & combined', () => {
    const states = {
      hover: { fill: '#3b82f6', stroke: { colors: '#93c5fd', widths: 2 }, shadow: '0 4px 10px rgba(0,0,0,0.2)' },
      active: { fill: '#1d4ed8', stroke: { colors: '#1e40af', widths: 3 } },
      focus: { stroke: { colors: '#38bdf8', widths: 3, glow: '0 0 6px #38bdf8' } },
      selected: { fill: '#7c3aed', stroke: { colors: '#c4b5fd', widths: 2 } },
      invalid: { fill: '#fef2f2', stroke: { colors: '#ef4444', widths: 2 } },
      disabled: { fill: '#94a3b8', stroke: { colors: '#64748b', widths: 1 } },
    };

    it('resolves all 6 interaction states individually via Shape.getEffectiveVisuals()', () => {
      const shape = new Shape();
      shape.processFill('#2563eb');
      shape.processStroke({ colors: '#111111', widths: 2 });

      expect(shape.getEffectiveVisuals({ interactionState: 'hover', states }).fill.color).toBe('#3b82f6');
      expect(shape.getEffectiveVisuals({ interactionState: 'active', states }).fill.color).toBe('#1d4ed8');
      expect(shape.getEffectiveVisuals({ interactionState: 'focus', states }).stroke.colors[0]).toBe('#38bdf8');
      expect(shape.getEffectiveVisuals({ interactionState: 'selected', states }).fill.color).toBe('#7c3aed');
      expect(shape.getEffectiveVisuals({ interactionState: 'invalid', states }).fill.color).toBe('#fef2f2');
      expect(shape.getEffectiveVisuals({ interactionState: 'disabled', states }).fill.color).toBe('#94a3b8');

      // String shorthand also works for all 6 states
      expect(shape.getEffectiveVisuals({ interactionState: 'hover', states }).shadow).toBe('0 4px 10px rgba(0,0,0,0.2)');
      const sShape = new (ShapeRegistry.get('hexagon'))();
      expect(sShape.getEffectiveVisuals('focus').stroke).toBeTruthy();
    });

    it('resolves combined interaction states cleanly (hover+focus, disabled+invalid, selected+hover, active+focus)', () => {
      const shape = new Shape();
      shape.processFill('#2563eb');
      shape.processStroke({ colors: '#111111', widths: 2 });

      // hover + focus: hover updates fill, focus updates glow, hover stroke applies
      const hoverFocus = shape.getEffectiveVisuals({
        interactionState: 'hover',
        isFocused: true,
        states,
      });
      expect(hoverFocus.fill.color).toBe('#3b82f6');
      expect(hoverFocus.stroke.glow).toBe('0 0 6px #38bdf8');

      // disabled + invalid: disabled suppresses hover/active and applies last over invalid
      const disabledInvalid = shape.getEffectiveVisuals({
        interactionState: 'hover',
        isDisabled: true,
        isInvalid: true,
        states,
      });
      expect(disabledInvalid.fill.color).toBe('#94a3b8');
      expect(disabledInvalid.stroke.colors[0]).toBe('#64748b');

      // selected + hover: selected applies first, then hover overrides fill
      const selectedHover = shape.getEffectiveVisuals({
        isSelected: true,
        isHovered: true,
        states,
      });
      expect(selectedHover.fill.color).toBe('#3b82f6');
      expect(selectedHover.stroke.colors[0]).toBe('#93c5fd');

      // active + focus: active overrides fill & stroke while focus glow persists
      const activeFocus = shape.getEffectiveVisuals({
        interactionState: 'active',
        isFocused: true,
        states,
      });
      expect(activeFocus.fill.color).toBe('#1d4ed8');
      expect(activeFocus.stroke.colors[0]).toBe('#1e40af');
      expect(activeFocus.stroke.glow).toBe('0 0 6px #38bdf8');
    });

    it('applies individual and combined interaction states via real DOM pointer/focus/API triggers', () => {
      const btnRef = UI.createButton('rectangle', {
        content: 'Stateful',
        toggle: true,
        dimensions: { width: 160, height: 52 },
        fill: '#2563eb',
        stroke: { colors: '#111111', widths: 2 },
        states,
        reference: false,
      });
      const btnEl = btnRef.getElement();

      // Hover
      btnEl.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
      expect(readSurfaceColors(btnEl).fill).toBe(normalizeColor('#3b82f6'));
      expect(btnEl.classList.contains('fw-btn--hovered')).toBe(true);

      // Hover + Focus combined
      btnEl.dispatchEvent(new FocusEvent('focus'));
      expect(btnEl.classList.contains('fw-btn--focused')).toBe(true);
      // Focus glow promotes rectangle to SVG mode while keeping hover fill
      expect(btnEl.classList.contains('fw-shape--svg')).toBe(true);
      expect(readSurfaceColors(btnEl).fill).toBe(normalizeColor('#3b82f6'));

      // Leave hover, keep focus -> focus stroke color visible
      btnEl.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
      expect(readSurfaceColors(btnEl).stroke).toBe(normalizeColor('#38bdf8'));

      // Blur -> back to base fill
      btnEl.dispatchEvent(new FocusEvent('blur'));
      expect(readSurfaceColors(btnEl).fill).toBe(normalizeColor('#2563eb'));

      // Click -> toggle selected + active clickPress
      btnEl.click();
      expect(btnEl.getAttribute('aria-pressed')).toBe('true');
      expect(btnEl.classList.contains('fw-btn--selected')).toBe(true);

      // Invalid
      btnRef.setInvalid(true);
      expect(btnEl.getAttribute('aria-invalid')).toBe('true');
      expect(readSurfaceColors(btnEl).fill).toBe(normalizeColor('#fef2f2'));

      // Disabled + Invalid combined -> disabled overlay wins
      btnRef.setDisabled(true);
      expect(btnEl.disabled).toBe(true);
      expect(readSurfaceColors(btnEl).fill).toBe(normalizeColor('#94a3b8'));
      btnRef.destroy();

      // Also verify ShapedInput focus + invalid + disabled DOM triggers
      const inputRef = UI.createInput('rectangle', {
        placeholder: 'State Input',
        dimensions: { width: 200, height: 48 },
        states,
        reference: false,
      });
      const inputEl = inputRef.getElement();
      const fieldEl = inputRef.getInputElement();

      fieldEl.dispatchEvent(new FocusEvent('focus', { bubbles: true }));
      expect(inputEl.classList.contains('fw-input--focused')).toBe(true);
      expect(readSurfaceColors(inputEl).stroke).toBe(normalizeColor('#38bdf8'));

      inputRef.setInvalid(true);
      expect(readSurfaceColors(inputEl).fill).toBe(normalizeColor('#fef2f2'));

      inputRef.setDisabled(true);
      expect(readSurfaceColors(inputEl).fill).toBe(normalizeColor('#94a3b8'));
      inputRef.destroy();
    });
  });

  describe('5. useSafePadding: true vs false vs explicit padding', () => {
    const SAFE_PADDING_WIDGETS = [
      'card',
      'dialog',
      'input',
      'button',
      'select',
      'textarea',
      'table',
    ];

    it.each(SAFE_PADDING_WIDGETS)(
      'honors useSafePadding: true, useSafePadding: false, and explicit padding on %s',
      (widgetName) => {
        const dims = { width: 220, height: 120 };
        const triShape = new (ShapeRegistry.get('triangle'))();
        const expectedSafe = triShape.getSafePadding(dims.width, dims.height);

        const refTrue = createWidget(widgetName, 'triangle', {
          dimensions: dims,
          useSafePadding: true,
        });
        const wrapTrue = refTrue.getElement().querySelector('[class$="__content"]');
        expect(wrapTrue.style.paddingTop).toBe(`${expectedSafe.top}px`);
        expect(wrapTrue.style.paddingRight).toBe(`${expectedSafe.right}px`);
        expect(wrapTrue.style.paddingBottom).toBe(`${expectedSafe.bottom}px`);
        expect(wrapTrue.style.paddingLeft).toBe(`${expectedSafe.left}px`);
        refTrue.destroy();

        const refFalse = createWidget(widgetName, 'triangle', {
          dimensions: dims,
          useSafePadding: false,
        });
        const wrapFalse = refFalse.getElement().querySelector('[class$="__content"]');
        expect(wrapFalse.style.padding).toBe('0px');
        refFalse.destroy();

        const refExplicit = createWidget(widgetName, 'triangle', {
          dimensions: dims,
          padding: { top: 4, right: 12, bottom: 6, left: 10 },
        });
        const wrapExplicit = refExplicit.getElement().querySelector('[class$="__content"]');
        expect(wrapExplicit.style.paddingTop).toBe('4px');
        expect(wrapExplicit.style.paddingRight).toBe('12px');
        expect(wrapExplicit.style.paddingBottom).toBe('6px');
        expect(wrapExplicit.style.paddingLeft).toBe('10px');
        refExplicit.destroy();
      }
    );
  });

  describe('6. Live Theme Switch Test (data-theme and .dark class, round-trip light <-> dark)', () => {
    it.each(['data-theme', 'class']) (
      'updates omitted-fill widgets and Button stroke cleanly when switching via %s',
      async (mechanism) => {
        resetTheme();
        const instances = [];
        for (const widgetName of NEUTRAL_SURFACE_WIDGETS) {
          for (const shapeName of ['rectangle', 'hexagon']) {
            instances.push({
              widgetName,
              shapeName,
              ref: createWidget(widgetName, shapeName, {
                dimensions: { width: 180, height: 64 },
              }),
            });
          }
        }
        const btnCss = UI.createButton('rectangle', {
          content: 'Btn',
          dimensions: { width: 120, height: 48 },
          reference: false,
        });
        const btnSvg = UI.createButton('hexagon', {
          content: 'BtnSvg',
          dimensions: { width: 140, height: 60 },
          reference: false,
        });

        // Verify initial Light mode
        for (const item of instances) {
          const colors = readSurfaceColors(item.ref.getElement());
          expect(colors.fill).toBe(normalizeColor('#ffffff'));
          expect(colors.stroke).toBe(normalizeColor('#cbd5e1'));
        }
        expect(readSurfaceColors(btnCss.getElement()).fill).toBe(normalizeColor('#2563eb'));
        expect(readSurfaceColors(btnCss.getElement()).stroke).toBe(normalizeColor('#111111'));
        expect(readSurfaceColors(btnSvg.getElement()).fill).toBe(normalizeColor('#2563eb'));
        expect(readSurfaceColors(btnSvg.getElement()).stroke).toBe(normalizeColor('#111111'));

        // Switch Light -> Dark
        if (mechanism === 'data-theme') {
          document.documentElement.setAttribute('data-theme', 'dark');
        } else {
          document.documentElement.classList.add('dark');
        }
        await flushMicrotasks();

        for (const item of instances) {
          const colors = readSurfaceColors(item.ref.getElement());
          expect(colors.fill).toBe(normalizeColor('#1e293b'));
          expect(colors.stroke).toBe(normalizeColor('#334155'));
        }
        expect(readSurfaceColors(btnCss.getElement()).fill).toBe(normalizeColor('#2563eb'));
        expect(readSurfaceColors(btnCss.getElement()).stroke).toBe(normalizeColor('#ffffff'));
        expect(readSurfaceColors(btnSvg.getElement()).fill).toBe(normalizeColor('#2563eb'));
        expect(readSurfaceColors(btnSvg.getElement()).stroke).toBe(normalizeColor('#ffffff'));

        // Switch Dark -> Light
        if (mechanism === 'data-theme') {
          document.documentElement.setAttribute('data-theme', 'light');
        } else {
          document.documentElement.classList.remove('dark');
        }
        await flushMicrotasks();

        for (const item of instances) {
          const colors = readSurfaceColors(item.ref.getElement());
          expect(colors.fill).toBe(normalizeColor('#ffffff'));
          expect(colors.stroke).toBe(normalizeColor('#cbd5e1'));
        }
        expect(readSurfaceColors(btnCss.getElement()).fill).toBe(normalizeColor('#2563eb'));
        expect(readSurfaceColors(btnCss.getElement()).stroke).toBe(normalizeColor('#111111'));
        expect(readSurfaceColors(btnSvg.getElement()).fill).toBe(normalizeColor('#2563eb'));
        expect(readSurfaceColors(btnSvg.getElement()).stroke).toBe(normalizeColor('#111111'));

        for (const item of instances) item.ref.destroy();
        btnCss.destroy();
        btnSvg.destroy();
      }
    );
  });
});
