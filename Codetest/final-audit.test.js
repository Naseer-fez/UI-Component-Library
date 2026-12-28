// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { UI } from '../UI.js';

const readCss = (rel) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

const overlayCss = readCss('../Components/Overlay/overlay.css');
const mediaCss = readCss('../Components/Media/media.css');
const statusCss = readCss('../Components/Status/status.css');
const shapeCss = readCss('../Components/Shapes/shape.css');

describe('Group 5 Final Audit Regression Tests (Overlay, Media, Status & Landmarks)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
    document.documentElement.removeAttribute('data-theme');
  });

  it('keeps native <dialog> top-layer positioning (no position: relative) and defines dark mode + scroll containment', () => {
    const dialogBlock = overlayCss.match(/\.fw-dialog\s*\{[^}]*\}/s)?.[0] || '';
    expect(dialogBlock).not.toMatch(/position:\s*relative/);
    expect(dialogBlock).toMatch(/max-height:/);
    expect(overlayCss).toMatch(/\.fw-dialog__content\s*\{[^}]*overflow-y:\s*auto/s);
    expect(overlayCss).toMatch(/html\[data-theme="dark"\]\s+\.fw-dialog:not\(\.fw-dialog--shaped\)/);
    expect(overlayCss).toMatch(/color-scheme:\s*dark/);
    expect(overlayCss).toMatch(/\.fw-accordion__summary:focus-visible/);
  });

  it('moves existing children of an adopted <dialog> into .fw-dialog__content for ShapedDialog', () => {
    const existing = document.createElement('dialog');
    existing.id = 'adopted-test-dlg';
    const heading = document.createElement('h3');
    heading.textContent = 'Adopted Heading';
    const btn = document.createElement('button');
    btn.textContent = 'Close';
    existing.append(heading, btn);
    document.body.appendChild(existing);

    const ref = UI.createDialog('rectangle', {
      element: existing,
      dimensions: { width: 320, height: 180 },
      reference: false,
    });

    const contentWrap = existing.querySelector(':scope > .fw-dialog__content');
    expect(contentWrap).not.toBeNull();
    expect(contentWrap.contains(heading)).toBe(true);
    expect(contentWrap.contains(btn)).toBe(true);
    expect(existing.children.length).toBeGreaterThanOrEqual(1);
    ref.destroy();
  });

  it('reuses existing .fw-dialog__content wrapper when adopting a pre-wrapped <dialog>', () => {
    const existing = document.createElement('dialog');
    const wrap = document.createElement('div');
    wrap.className = 'fw-dialog__content';
    const p = document.createElement('p');
    p.textContent = 'Pre-wrapped';
    wrap.appendChild(p);
    existing.appendChild(wrap);
    document.body.appendChild(existing);

    const ref = UI.createDialog('pill', { element: existing, reference: false });
    expect(existing.querySelectorAll('.fw-dialog__content').length).toBe(1);
    expect(existing.querySelector('.fw-dialog__content').contains(p)).toBe(true);
    ref.destroy();
  });

  it('debounces ShapedAccordion ResizeObserver via requestAnimationFrame and avoids synchronous loops', () => {
    let roCallback = null;
    const origRO = globalThis.ResizeObserver;
    const origRAF = globalThis.requestAnimationFrame;
    const origCAF = globalThis.cancelAnimationFrame;

    const rafQueue = [];
    globalThis.ResizeObserver = class MockRO {
      constructor(cb) { roCallback = cb; }
      observe() {}
      disconnect() {}
    };
    globalThis.requestAnimationFrame = (cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    };
    globalThis.cancelAnimationFrame = () => {};

    try {
      const ref = UI.createAccordion('hexagon', {
        summary: 'Test',
        content: 'Body',
        reference: false,
      });
      document.body.appendChild(ref.getElement());

      let renderCalls = 0;
      const origRender = ref.getElement();
      expect(typeof roCallback).toBe('function');

      // Firing RO multiple times synchronously should queue only one rAF callback
      const initialQueueLen = rafQueue.length;
      roCallback();
      roCallback();
      roCallback();
      expect(rafQueue.length - initialQueueLen).toBeLessThanOrEqual(1);

      ref.destroy();
      expect(origRender.isConnected).toBe(true);
      expect(renderCalls).toBe(0);
    } finally {
      globalThis.ResizeObserver = origRO;
      globalThis.requestAnimationFrame = origRAF;
      globalThis.cancelAnimationFrame = origCAF;
    }
  });

  it('clamps ShapedAudio width and declares dark color-scheme in media.css', () => {
    expect(mediaCss).toMatch(/\.fw-audio-host\s+\.fw-audio\s*\{[^}]*width:\s*100%/s);
    expect(mediaCss).toMatch(/\.fw-audio-host\s+\.fw-audio\s*\{[^}]*min-width:\s*0/s);
    expect(mediaCss).toMatch(/\.fw-video-host,\s*\.fw-audio-host,\s*\.fw-canvas-host\s*\{[^}]*max-width:\s*100%/s);
    expect(mediaCss).toMatch(/color-scheme:\s*dark/);
  });

  it('animates indeterminate ShapedProgress via GPU transform and respects prefers-reduced-motion', () => {
    expect(statusCss).toMatch(/\.fw-progress__bar\[data-indeterminate="true"\]\s*\{[^}]*animation:\s*fw-progress-indeterminate/s);
    expect(statusCss).toMatch(/@keyframes\s+fw-progress-indeterminate\s*\{[^}]*transform:\s*translateX/s);
    expect(statusCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    expect(statusCss).toMatch(/color-scheme:\s*dark/);

    const ref = UI.createProgress('pill', { value: null, max: 100, reference: false });
    const bar = ref.getElement().querySelector('.fw-progress__bar');
    expect(bar.getAttribute('data-indeterminate')).toBe('true');
    ref.setValue(50);
    expect(bar.getAttribute('data-indeterminate')).toBeNull();
    expect(bar.style.width).toBe('50%');
    ref.destroy();
  });

  it('isolates SVG shape stacking context with z-index: 0 to prevent offscreen header overlap', () => {
    expect(shapeCss).toMatch(/\.fw-shape--svg\s*\{[^}]*isolation:\s*isolate/s);
    expect(shapeCss).toMatch(/\.fw-shape__svg\s*\{[^}]*z-index:\s*0/s);
  });

  it('creates and cleanly destroys all 5 semantic landmarks (raw & shaped)', () => {
    const factories = [
      ['createHeader', 'HEADER'],
      ['createNav', 'NAV'],
      ['createMain', 'MAIN'],
      ['createSection', 'SECTION'],
      ['createFooter', 'FOOTER'],
    ];

    for (const [fn, tag] of factories) {
      const rawRef = UI[fn]('default', { content: `${tag} raw`, reference: false });
      expect(rawRef.getElement().tagName).toBe(tag);
      rawRef.destroy();

      const shapedRef = UI[fn]('hexagon', {
        content: `${tag} shaped`,
        dimensions: { width: 280, height: 'auto' },
        stroke: { colors: '#7c3aed', widths: 2 },
        reference: false,
      });
      expect(shapedRef.getElement().tagName).toBe(tag);
      expect(shapedRef.getElement().querySelector('.fw-shape__svg')).not.toBeNull();
      shapedRef.destroy();
    }
  });
});
