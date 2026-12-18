// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI, Identifiers, Css } from '../UI.js';
import { BaseComponent } from '../Components/BaseComponent.js';
import { Gateway } from '../Components/Gateway.js';

describe('BaseComponent, Text validation/events/dimensions, Identifiers/Css edge cases, and Gateway.defineComponent', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Identifiers._registry.clear();
  });

  it('BaseComponent manages element creation, classes, Identifiers, Css, events, and destroy()', () => {
    const onClick = vi.fn();
    const comp = new BaseComponent(
      {
        className: 'custom-card',
        ariaLabel: 'Info Card',
        identifiers: { id: 'card-1', className: 'id-cls', name: 'infoCard' },
        css: { padding: '16px', '--card-gap': '8px' },
        events: { click: onClick },
      },
      'fw-card',
      'section'
    );

    const el = comp.getElement();
    expect(el.tagName).toBe('SECTION');
    expect(el.getAttribute('aria-label')).toBe('Info Card');
    expect(comp.getClass()).toBe('fw-card id-cls custom-card');
    expect(el.id).toBe('card-1');
    expect(el.getAttribute('name')).toBe('infoCard');
    expect(el.style.padding).toBe('16px');
    expect(el.style.getPropertyValue('--card-gap')).toBe('8px');
    expect(Identifiers.get('card-1')).toBeTruthy();

    comp._variantClass = 'fw-card--elevated';
    comp._stateClasses.add('fw-card--active');
    comp.setClass('updated-card');
    expect(comp.getClass()).toBe('fw-card fw-card--elevated fw-card--active id-cls updated-card');

    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);

    const ref = comp.getReference();
    expect(ref.getElement()).toBe(el);
    expect(ref.getIdentifiers()).toEqual({ id: 'card-1', className: 'id-cls', name: 'infoCard' });
    expect(ref.getCss()).toEqual({ padding: '16px', '--card-gap': '8px' });

    ref.destroy();
    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(Identifiers.get('card-1')).toBeNull();
  });

  it('Text subclasses (glow, gradient, outline, shimmer) render dimensions properly', () => {
    for (const variant of ['glow', 'gradient', 'outline', 'shimmer']) {
      const el = UI.createText(variant, {
        content: variant,
        dimensions: { width: 220, maxWidth: '95%', minHeight: 36 },
      });
      expect(el).toBeInstanceOf(HTMLElement);
      expect(el.style.width).toBe('220px');
      expect(el.style.maxWidth).toBe('95%');
      expect(el.style.minHeight).toBe('36px');
    }
  });

  it('Text validates nested attributes (negative dimensions, maxLines <= 0, malformed fill.stops) via ErrorHandler, logs, and returns null', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const negDim = UI.createText('default', {
      content: 'Bad Dim',
      dimensions: { width: -10 },
    });
    expect(negDim).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('[UIFramework:Text]'));
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('dimensions.width'));

    errSpy.mockClear();
    const badMaxLines = UI.createText('default', {
      content: 'Bad Lines',
      layout: { maxLines: 0 },
    });
    expect(badMaxLines).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('layout.maxLines'));

    errSpy.mockClear();
    const badStopsArray = UI.createText('gradient', {
      content: 'Bad Stops',
      fill: { stops: 'red, blue' },
    });
    expect(badStopsArray).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('fill.stops'));

    errSpy.mockClear();
    const badStopEntry = UI.createText('gradient', {
      content: 'Bad Stop Entry',
      fill: { stops: [{ offset: '50%' }] },
    });
    expect(badStopEntry).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('fill.stops'));

    errSpy.mockRestore();
  });

  it('Text supports events via BaseComponent and cleans them up on destroy()', () => {
    const onClick = vi.fn();
    const ref = UI.createText('default', {
      content: 'Clickable Text',
      reference: false,
      events: { click: onClick },
    });
    expect(ref).toBeTruthy();
    const el = ref.getElement();

    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);

    ref.destroy();
    el.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Identifiers clears id/name when updated to empty and handles duplicate name registrations safely', () => {
    const t1 = UI.createText('default', {
      content: 'First',
      reference: false,
      identifiers: { id: 'first-id', name: 'sharedGroup' },
    });
    const t2 = UI.createText('default', {
      content: 'Second',
      reference: false,
      identifiers: { id: 'second-id', name: 'sharedGroup' },
    });

    const el2 = t2.getElement();

    const group = Identifiers.get('sharedGroup');
    expect(Array.isArray(group)).toBe(true);
    expect(group).toHaveLength(2);

    // Destroying first leaves second intact
    t1.destroy();
    expect(Identifiers.get('first-id')).toBeNull();
    const remaining = Identifiers.get('sharedGroup');
    expect(remaining).toBeTruthy();
    expect(Array.isArray(remaining)).toBe(false);
    expect(remaining.getElement()).toBe(el2);

    // Updating second to empty identifiers clears id and name attributes & registry
    t2.setIdentifiers({ id: '', name: '' });
    expect(el2.hasAttribute('id')).toBe(false);
    expect(el2.hasAttribute('name')).toBe(false);
    expect(Identifiers.get('second-id')).toBeNull();
    expect(Identifiers.get('sharedGroup')).toBeNull();
  });

  it('Css tracks applied properties per element and cleanly replaces stale properties on setCss()', () => {
    const ref = UI.createText('default', {
      content: 'Styled',
      reference: false,
      dimensions: { width: 180 },
      css: { marginTop: '12px', color: 'red', '--token': '10px' },
    });
    const el = ref.getElement();
    expect(el.style.width).toBe('180px');
    expect(el.style.marginTop).toBe('12px');
    expect(el.style.color).toBe('red');
    expect(el.style.getPropertyValue('--token')).toBe('10px');

    // Replace with CSS string: previous css props are cleared, dimensions.width stays
    ref.setCss('padding: 8px; opacity: 0.8;');
    expect(el.style.padding).toBe('8px');
    expect(el.style.opacity).toBe('0.8');
    expect(el.style.marginTop).toBe('');
    expect(el.style.color).toBe('');
    expect(el.style.getPropertyValue('--token')).toBe('');
    expect(el.style.width).toBe('180px');

    // Replace with empty object: clears previously applied css props
    ref.setCss({});
    expect(el.style.padding).toBe('');
    expect(el.style.opacity).toBe('');
    expect(el.style.width).toBe('180px');
  });

  it('Gateway.defineComponent provides plug-and-play registration, auto-append, and creation', () => {
    class MockCard extends BaseComponent {
      constructor(attributes = {}) {
        super(attributes, 'fw-card', 'div');
        this._variantClass = 'fw-card--basic';
        this._applyClasses();
      }
      render() {}
    }

    const cardDef = Gateway.defineComponent('Card', {
      variants: [['basic', MockCard]],
      schema: { className: ['string'], css: ['object', 'string'], reference: ['boolean'] },
      defaultVariant: 'basic',
    });

    const el = cardDef.create('basic', { className: 'demo-card' });
    expect(el).toBeInstanceOf(HTMLElement);
    expect(el.className).toBe('fw-card fw-card--basic demo-card');
    expect(document.body.contains(el)).toBe(true);

    const elExplicit = cardDef.create('basic', { className: 'demo-card', reference: true });
    expect(elExplicit).toBeInstanceOf(HTMLElement);

    const ref = cardDef.create('basic', { className: 'demo-card', reference: false });
    expect(ref.getClass()).toBe('fw-card fw-card--basic demo-card');
    expect(ref.getElement()).toBeInstanceOf(HTMLElement);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(UI.createButton('pizza', { reference: 'yes' })).toBeNull();
    expect(UI.createText('default', { reference: 123 })).toBeNull();
    expect(errSpy).toHaveBeenCalledTimes(2);
    errSpy.mockRestore();

    const reg = cardDef.register('elevated', MockCard);
    expect(reg).toBe(true);
    expect(Gateway.getPublicApi().createCard).toBe(cardDef.create);
    expect(Gateway.getPublicApi().registerCard).toBe(cardDef.register);
    Gateway._components.delete('card');
  });

  it('auto-injects component CSS <link> tags into document.head without duplicates', () => {
    const linksBefore = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'));
    expect(linksBefore.length).toBeGreaterThanOrEqual(8);
    expect(linksBefore.some((l) => l.href.endsWith('/Components/Shapes/shape.css'))).toBe(true);
    expect(linksBefore.some((l) => l.href.endsWith('/Components/Table/table.css'))).toBe(true);
    expect(linksBefore.some((l) => l.href.endsWith('/Components/Input/input.css'))).toBe(true);

    // Calling loadStylesheets again must not add duplicate <link> elements
    const injectedSecond = UI.loadStylesheets();
    expect(injectedSecond).toHaveLength(0);
    const linksAfter = document.head.querySelectorAll('link[rel="stylesheet"]');
    expect(linksAfter.length).toBe(linksBefore.length);
  });
});
