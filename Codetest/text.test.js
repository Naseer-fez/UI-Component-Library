// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('UI.createText(variantType, attributes)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates a default semantic <span> safely using textContent (XSS-safe) and auto-appends DOM element to body', () => {
    const xssPayload = '<img src=x onerror=alert(1)>';
    const el = UI.createText('default', { content: xssPayload });
    expect(el).toBeInstanceOf(HTMLElement);
    expect(document.body.contains(el)).toBe(true);
    expect(el.tagName).toBe('SPAN');
    expect(el.className).toContain('fw-text');
    expect(el.className).toContain('fw-text--default');
    expect(el.textContent).toBe(xssPayload);
    expect(el.querySelector('img')).toBeNull();
  });

  it('supports configurable semantic tags (p, h1..h6, label with htmlFor)', () => {
    const heading = UI.createText('default', { tag: 'h2', text: 'Section Title' });
    expect(heading).toBeInstanceOf(HTMLElement);
    expect(heading.tagName).toBe('H2');

    const label = UI.createText('default', {
      tag: 'label',
      htmlFor: 'email-input',
      content: 'Email',
    });
    expect(label).toBeInstanceOf(HTMLElement);
    expect(label.tagName).toBe('LABEL');
    expect(label.htmlFor).toBe('email-input');
  });

  it('renders gradient, outline, glow, shimmer, and typewriter variants', () => {
    const gradEl = UI.createText('gradient', {
      content: 'Grad',
      fill: { angle: 45, stops: ['#38bdf8', '#ec4899'] },
    });
    expect(gradEl).toBeInstanceOf(HTMLElement);
    expect(gradEl.className).toContain('fw-text--gradient');
    expect(gradEl.style.backgroundImage).toContain('linear-gradient(45deg');
    expect(gradEl.style.color).toBe('transparent');

    const outEl = UI.createText('outline', {
      content: 'Out',
      stroke: { width: 2, color: '#f43f5e', mode: 'both' },
    });
    expect(outEl).toBeInstanceOf(HTMLElement);
    expect(outEl.className).toContain('fw-text--outline');
    expect(outEl.style.textShadow).toContain('#f43f5e');

    const glowEl = UI.createText('glow', { content: 'Glow' });
    expect(glowEl).toBeInstanceOf(HTMLElement);
    expect(glowEl.style.textShadow).toContain('rgba(56, 189, 248');

    const shimmerEl = UI.createText('shimmer', {
      content: 'Shine',
      behaviour: { shimmerDuration: 1500 },
    });
    expect(shimmerEl).toBeInstanceOf(HTMLElement);
    expect(shimmerEl.className).toContain('fw-text--shimmer');
    expect(shimmerEl.style.getPropertyValue('--fw-text-shimmer-duration')).toBe('1500ms');

    const tw = UI.createText('typewriter', {
      content: 'Hello',
      reference: false,
      behaviour: { mode: 'typing', speed: 50, reducedMotion: false },
    });
    expect(tw).toBeTruthy();
    const twEl = tw.getElement();
    expect(twEl.textContent).toBe('');
    vi.advanceTimersByTime(150);
    expect(twEl.textContent).toBe('Hel');
    vi.advanceTimersByTime(150);
    expect(twEl.textContent).toBe('Hello');
    tw.destroy();
  });

  it('supports typewriter clip mode and respects reducedMotion', () => {
    const clipEl = UI.createText('typewriter', {
      content: 'Clipped',
      behaviour: { mode: 'clip', speed: 40, reducedMotion: false },
    });
    expect(clipEl).toBeInstanceOf(HTMLElement);
    expect(clipEl.className).toContain('fw-text--typewriter-clip');

    const reducedEl = UI.createText('typewriter', {
      content: 'Instant',
      behaviour: { reducedMotion: true },
    });
    expect(reducedEl).toBeInstanceOf(HTMLElement);
    expect(reducedEl.textContent).toBe('Instant');
    expect(reducedEl.className).not.toContain('fw-text--typewriter-caret');
  });

  it('supports truncation, multi-line clamping, and className overrides', () => {
    const ref = UI.createText('default', {
      tag: 'p',
      content: 'Long text...',
      reference: false,
      className: 'my-custom-text',
      layout: { maxLines: 3, userSelect: 'none' },
    });
    expect(ref).toBeTruthy();
    const el = ref.getElement();
    expect(el.className).toContain('fw-text--clamp');
    expect(el.className).toContain('my-custom-text');
    expect(el.style.webkitLineClamp).toBe('3');
    expect(el.style.userSelect).toBe('none');

    ref.setClass('another-class');
    expect(ref.getClass()).toContain('another-class');
    expect(ref.getClass()).not.toContain('my-custom-text');
  });

  it('updates styles in place via live setters without recreating the DOM element', () => {
    const ref = UI.createText('default', { content: 'Live', reference: false });
    const originalNode = ref.getElement();

    ref.setTypography({ fontSize: 24, fontWeight: 700, textTransform: 'uppercase' });
    ref.setFill({ angle: 90, stops: ['#22d3ee', '#818cf8'] });
    ref.setStroke({ width: 1, color: '#000', mode: 'shadow' });
    ref.setShadow({ x: 0, y: 2, blur: 10, color: 'rgba(0,0,0,0.5)' });
    ref.setLayout({ ellipsis: true });
    ref.setBehaviour({ hoverEffect: 'lift', reducedMotion: false });
    ref.setText('Updated');

    expect(ref.getElement()).toBe(originalNode);
    expect(originalNode.textContent).toBe('Updated');
    expect(originalNode.style.fontSize).toBe('24px');
    expect(originalNode.style.textTransform).toBe('uppercase');
    expect(originalNode.style.backgroundImage).toContain('linear-gradient');
    expect(originalNode.style.textShadow).toContain('rgba(0,0,0,0.5)');
    expect(originalNode.className).toContain('fw-text--truncate');
    expect(originalNode.className).toContain('fw-text--hover-lift');
  });

  it('delegates invalid variantType, tag, and malformed attributes to ErrorHandler, logs, and returns null', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const badVariant = UI.createText('unknown');
    expect(badVariant).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('[UIFramework:UI.createText]'));

    errSpy.mockClear();
    const badAttrs = UI.createText('default', ['not', 'an', 'object']);
    expect(badAttrs).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('plain object'));

    errSpy.mockClear();
    const badTag = UI.createText('default', { tag: 'script', content: 'x' });
    expect(badTag).toBeNull();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid tag'));

    errSpy.mockRestore();
  });

  it('composes Text cleanly inside Button (DOM Node, ComponentReference, and config) with lifecycle safety', () => {
    const domText = UI.createText('glow', { content: 'DOM Text' });
    const btnDom = UI.createButton('pizza', { text: domText });
    expect(btnDom).toBeInstanceOf(HTMLButtonElement);
    expect(btnDom.querySelector('.fw-btn__content').contains(domText)).toBe(true);
    expect(domText.style.pointerEvents).toBe('none');

    const extText = UI.createText('glow', { content: 'External', reference: false });
    const destroySpy = vi.spyOn(extText, 'destroy');

    const btn1 = UI.createButton('pizza', {
      text: extText,
      reference: false,
      shape: { angle: 90, rotateText: true },
    });
    expect(btn1).toBeTruthy();
    const btn1El = btn1.getElement();
    const contentWrap1 = btn1El.querySelector('.fw-btn__content');
    expect(contentWrap1.contains(extText.getElement())).toBe(true);
    expect(extText.getElement().style.pointerEvents).toBe('none');
    expect(contentWrap1.style.transform).toBe('rotate(90deg)');

    // External Text is NOT destroyed when Button is destroyed
    btn1.destroy();
    expect(destroySpy).not.toHaveBeenCalled();

    // Config-based Text inside Button
    const btn2 = UI.createButton('pizza', {
      reference: false,
      text: {
        variant: 'gradient',
        content: 'Config Text',
        fill: { stops: ['#fde047', '#f97316'] },
      },
    });
    expect(btn2).toBeTruthy();
    const mountedEl = btn2.getElement().querySelector('.fw-text--gradient');
    expect(mountedEl).toBeTruthy();
    expect(mountedEl.textContent).toBe('Config Text');
    expect(mountedEl.style.pointerEvents).toBe('none');

    // Switching back to plain string works cleanly
    btn2.setText('Plain Label');
    expect(btn2.getElement().querySelector('.fw-text--gradient')).toBeNull();
    expect(btn2.getElement().querySelector('.fw-btn__label').textContent).toBe('Plain Label');
    btn2.destroy();
  });
});
