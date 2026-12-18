// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import { UI } from '../UI.js';
import { Card } from '../Components/Card/Card.js';

function readCss(relPath) {
  return fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
}

describe('Group 2 + Shared Interactive & Media Audit Regressions', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  describe('1. Button & PizzaButton', () => {
    it('enforces max-width, min-width: 0, and ellipsis truncation rules in button.css', () => {
      const css = readCss('../Components/Button/button.css');
      expect(css).toMatch(/\.fw-btn\s*\{[^}]*max-width:\s*100%/s);
      expect(css).toMatch(/\.fw-btn__content\s*\{[^}]*max-width:\s*100%[^}]*min-width:\s*0/s);
      expect(css).toMatch(/\.fw-btn__label\s*\{[^}]*overflow:\s*hidden[^}]*text-overflow:\s*ellipsis/s);
    });

    it('applies :focus-visible drop-shadow on host selectors in shape.css and pizza-button.css', () => {
      const shapeCss = readCss('../Components/Shapes/shape.css');
      const pizzaCss = readCss('../Components/Button/Pizza/pizza-button.css');

      expect(shapeCss).toMatch(/\.fw-shape--svg:focus-visible\s*\{[^}]*filter:\s*drop-shadow\(/s);
      expect(shapeCss).not.toMatch(/\.fw-shape--svg:focus-visible\s*>\s*\.fw-shape__svg/);

      expect(pizzaCss).toMatch(/\.fw-btn--pizza:focus-visible\s*\{[^}]*filter:\s*drop-shadow\(/s);
      expect(pizzaCss).not.toMatch(/\.fw-btn--pizza:focus-visible\s+.*\.fw-btn__svg/);

      const pizza = UI.createButton('pizza', {
        content: 'Slice',
        dimensions: { width: 120, height: 120 },
        shadow: '0 4px 10px rgba(0,0,0,0.4)',
      });
      expect(pizza.classList.contains('fw-shape--svg')).toBe(true);
      expect(pizza.classList.contains('fw-btn--pizza')).toBe(true);
      expect(pizza.querySelector('.fw-shape__svg').style.filter).toContain('drop-shadow(');
    });

    it('clamps ShapedButton width: "auto" to narrower parent content width and includes CSS border insets', () => {
      const parent = document.createElement('div');
      parent.style.paddingLeft = '12px';
      parent.style.paddingRight = '12px';
      Object.defineProperty(parent, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ width: 184, height: 200, top: 0, left: 0, right: 184, bottom: 200 }),
      });
      document.body.appendChild(parent);

      const narrowRef = UI.createButton('rectangle', {
        content: 'Very Long Button Label That Exceeds Parent Container Width Easily',
        dimensions: { width: 'auto', height: 'auto' },
        reference: false,
      });
      const narrowEl = narrowRef.getElement();
      parent.appendChild(narrowEl);
      narrowRef.setText('Very Long Button Label That Exceeds Parent Container Width Easily');
      expect(parseFloat(narrowEl.style.width)).toBeLessThanOrEqual(160);
      narrowRef.destroy();

      // CSS border insets (widths: 4 -> +8px on both axes in CSS mode)
      const noBorder = UI.createButton('rectangle', {
        content: { shape: 'rectangle', dimensions: { width: 140, height: 50 }, fill: '#38bdf8' },
        dimensions: { width: 'auto', height: 'auto' },
        stroke: { colors: '#0ea5e9', widths: 0 },
        reference: false,
      });
      const withBorder = UI.createButton('rectangle', {
        content: { shape: 'rectangle', dimensions: { width: 140, height: 50 }, fill: '#38bdf8' },
        dimensions: { width: 'auto', height: 'auto' },
        stroke: { colors: '#0ea5e9', widths: 4 },
        reference: false,
      });
      expect(parseFloat(withBorder.getElement().style.width)).toBe(
        parseFloat(noBorder.getElement().style.width) + 8
      );
      expect(parseFloat(withBorder.getElement().style.height)).toBe(
        parseFloat(noBorder.getElement().style.height) + 8
      );
      noBorder.destroy();
      withBorder.destroy();
    });

    it('defers ShapedButton ResizeObserver via rAF without loops and cancels _resizeRafId on destroy', () => {
      vi.useFakeTimers();
      let roCallback = null;
      const disconnectSpy = vi.fn();
      const origRO = globalThis.ResizeObserver;
      globalThis.ResizeObserver = class MockRO {
        constructor(cb) {
          roCallback = cb;
        }
        observe() {}
        disconnect() {
          disconnectSpy();
        }
      };

      const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
        return setTimeout(() => cb(performance.now()), 16);
      });
      const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
        clearTimeout(id);
      });

      try {
        const ref = UI.createButton('rectangle', {
          content: 'Resize Check',
          dimensions: { width: 'auto', height: 'auto' },
          reference: false,
        });
        const el = ref.getElement();

        // Flush initial mount rAF
        vi.advanceTimersByTime(20);
        const initialRafCount = rafSpy.mock.calls.length;

        let curW = 140;
        Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => curW });
        Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 56 });

        // Fire RO twice with changed size before rAF runs -> coalesced to 1 rAF
        roCallback();
        roCallback();
        expect(rafSpy.mock.calls.length - initialRafCount).toBe(1);

        // Same size callback -> ignored (no new rAF)
        vi.advanceTimersByTime(20);
        roCallback();
        expect(rafSpy.mock.calls.length - initialRafCount).toBe(1);

        // Trigger pending rAF then destroy before it fires -> cancels _resizeRafId
        curW = 200;
        roCallback();
        expect(rafSpy.mock.calls.length - initialRafCount).toBe(2);
        ref.destroy();
        expect(cancelSpy).toHaveBeenCalled();
        expect(disconnectSpy).toHaveBeenCalled();
      } finally {
        globalThis.ResizeObserver = origRO;
      }
    });
  });

  describe('2. Card & Banner', () => {
    it('allows wrapping in card.css and keeps left-right / right-left top & bottom slots full-row', () => {
      const css = readCss('../Components/Card/card.css');
      expect(css).toMatch(
        /\.fw-card__body\s+\.fw-content-text,\s*\.fw-card__slot\s+\.fw-content-text\s*\{[^}]*white-space:\s*normal[^}]*overflow-wrap:\s*anywhere[^}]*word-break:\s*break-word/s
      );
      expect(css).toMatch(
        /\.fw-card--layout-left-right\s+\.fw-card__slot--top[\s\S]*\.fw-card--layout-right-left\s+\.fw-card__slot--bottom\s*\{[^}]*flex:\s*1\s+0\s+100%/s
      );
    });

    it('accounts for CSS border insets and auto re-measurement in ShapedCard', () => {
      // CSS border insets (widths: 4 -> +8px on both axes in CSS mode when content exceeds baseAutoSize)
      const noBorder = UI.createCard('rectangle', {
        content: 'Border Inset Auto Sizing Content',
        dimensions: { width: 'auto', height: 'auto' },
        stroke: { colors: '#38bdf8', widths: 0 },
        reference: false,
      });
      const noBorderWrap = noBorder.getElement().querySelector('.fw-card__content');
      Object.defineProperty(noBorderWrap, 'scrollWidth', { configurable: true, get: () => 240 });
      Object.defineProperty(noBorderWrap, 'scrollHeight', { configurable: true, get: () => 140 });
      noBorder.setText('Border Inset Auto Sizing Content');

      const withBorder = UI.createCard('rectangle', {
        content: 'Border Inset Auto Sizing Content',
        dimensions: { width: 'auto', height: 'auto' },
        stroke: { colors: '#38bdf8', widths: 5 },
        reference: false,
      });
      const withBorderWrap = withBorder.getElement().querySelector('.fw-card__content');
      Object.defineProperty(withBorderWrap, 'scrollWidth', { configurable: true, get: () => 240 });
      Object.defineProperty(withBorderWrap, 'scrollHeight', { configurable: true, get: () => 140 });
      withBorder.setText('Border Inset Auto Sizing Content');

      expect(parseFloat(withBorder.getElement().style.width)).toBe(
        parseFloat(noBorder.getElement().style.width) + 10
      );
      expect(parseFloat(withBorder.getElement().style.height)).toBe(
        parseFloat(noBorder.getElement().style.height) + 10
      );

      // Clamps auto width when rendered bounding rect is narrower than resolved auto width
      const clampedCard = UI.createCard('rectangle', {
        content: 'Auto Card',
        dimensions: { width: 'auto', height: 'auto' },
        reference: false,
      });
      const el = clampedCard.getElement();
      Object.defineProperty(el, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ width: 140, height: 120, top: 0, left: 0, right: 140, bottom: 120 }),
      });
      clampedCard.setText('Updated Long Text');
      const wrap = el.querySelector('.fw-card__content');
      expect(wrap.style.padding).toBeTruthy();

      noBorder.destroy();
      withBorder.destroy();
      clampedCard.destroy();
    });

    it('skips nested child component text in BaseComponent.fitTextContent() when parent Card renders and preserves nested overflow/a nodes', () => {
      const nestedBtnRef = UI.createButton('rectangle', {
        content: 'Nested Button Label',
        dimensions: { width: 100, height: 44 },
        typography: { fontSize: '20px' },
        minFontSize: 10,
        reference: false,
      });
      const btnEl = nestedBtnRef.getElement();
      const labelEl = btnEl.querySelector('.fw-btn__label');
      labelEl.style.fontSize = '12.50px';
      labelEl.dataset.fwFitFont = '1';
      labelEl.dataset.fwBaseFont = '20px';

      const nestedCardRef = UI.createCard('rectangle', {
        content: 'Nested Card Copy',
        dimensions: { width: 140, height: 60 },
        reference: false,
      });
      const nestedCardEl = nestedCardRef.getElement();

      const cardRef = UI.createCard('rectangle', {
        dimensions: { width: 320, height: 220 },
        content: [
          { variant: 'default', content: 'Parent Card Copy' },
          nestedBtnRef,
          nestedCardRef,
        ],
        reference: false,
      });

      const cardEl = cardRef.getElement();
      const cardBodyText = cardEl.querySelector('.fw-card__body > .fw-text');
      expect(cardBodyText.classList.contains('fw-text--fit-container')).toBe(true);
      // Nested button and nested card must NOT receive .fw-text--fit-container or overflow: hidden from parent
      expect(btnEl.classList.contains('fw-text--fit-container')).toBe(false);
      expect(btnEl.style.overflow).not.toBe('hidden');
      expect(nestedCardEl.classList.contains('fw-text--fit-container')).toBe(false);
      expect(nestedCardEl.style.overflow).not.toBe('hidden');
      // Nested button's label must NOT be touched/overwritten by parent Card's fitTextContent
      expect(labelEl.style.fontSize).toBe('12.5px');
      expect(labelEl.dataset.fwFitFont).toBe('1');

      cardRef.destroy();
      nestedBtnRef.destroy();
      nestedCardRef.destroy();

      // Card passed a native <a href="#x">X</a> Node preserves the <a> element
      const rawAnchor = document.createElement('a');
      rawAnchor.href = '#x';
      rawAnchor.textContent = 'X';
      const cardWithAnchor = UI.createCard('rectangle', { content: rawAnchor });
      const preservedA = cardWithAnchor.querySelector('a[href="#x"]');
      expect(preservedA).not.toBeNull();
      expect(preservedA.textContent).toBe('X');
    });

    it('validates Banner CSS wrapping/padding/close size and _fitContentToBox minFont >= 10 with omitted theme defaulting to light', () => {
      const bannerCss = readCss('../Components/Banner/banner.css');
      expect(bannerCss).toMatch(
        /\.fw-banner__content\s*\{[^}]*flex-wrap:\s*wrap[^}]*padding:\s*2px\s+26px\s+2px\s+8px[^}]*overflow-y:\s*auto/s
      );
      expect(bannerCss).toMatch(
        /\.fw-banner__content\s*>\s*\.fw-btn,\s*\.fw-banner__content\s*>\s*button\s*\{[^}]*flex-shrink:\s*0/s
      );
      expect(bannerCss).toMatch(/\.fw-banner__close\s*\{[^}]*width:\s*24px;\s*height:\s*24px/s);

      // Omitted theme remains 'light' even if documentElement has data-theme="dark"
      document.documentElement.setAttribute('data-theme', 'dark');
      const actionBtn = UI.createButton('pill', {
        content: 'Retry',
        dimensions: { width: 72, height: 44 },
        typography: { fontSize: '14px' },
      });
      const bannerRef = UI.createBanner('failure', {
        content: ['A very long error banner message that overflows the box', actionBtn],
        reference: false,
      });
      const bannerEl = bannerRef.getElement();
      expect(bannerEl.getAttribute('data-theme')).toBe('light');
      expect(bannerEl.querySelector('.fw-banner__close')).not.toBeNull();

      const contentEl = bannerEl.querySelector('.fw-banner__content');
      Object.defineProperty(contentEl, 'clientWidth', { configurable: true, get: () => 180 });
      Object.defineProperty(contentEl, 'clientHeight', { configurable: true, get: () => 52 });
      Object.defineProperty(contentEl, 'scrollWidth', { configurable: true, get: () => 170 });
      Object.defineProperty(contentEl, 'scrollHeight', {
        configurable: true,
        get() {
          const span = contentEl.querySelector('.fw-banner__text');
          const fs = parseFloat(span?.style.fontSize) || 12;
          return fs > 10.5 ? 78 : 48;
        },
      });

      bannerRef.setContent(['A very long error banner message that overflows the box', actionBtn]);
      const fittedFs = parseFloat(contentEl.querySelector('.fw-banner__text').style.fontSize);
      expect(fittedFs).toBeGreaterThanOrEqual(10);
      expect(fittedFs).toBeLessThanOrEqual(10.5);
      // Nested button fontSize is preserved (excluded from _fitContentToBox textTargets)
      expect(actionBtn.style.fontSize).toBe('14px');

      bannerRef.destroy();
    });

    it('cancels _fitRafId and disconnects _contentResizeObserver on Banner.destroy()', () => {
      vi.useFakeTimers();
      let roCallback = null;
      const disconnectSpy = vi.fn();
      const origRO = globalThis.ResizeObserver;
      globalThis.ResizeObserver = class MockRO {
        constructor(cb) {
          roCallback = cb;
        }
        observe() {}
        disconnect() {
          disconnectSpy();
        }
      };
      const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');

      try {
        const bannerRef = UI.createBanner('success', {
          content: 'Lifecycle check',
          animation: 'none',
          reference: false,
        });
        const contentEl = bannerRef.getElement().querySelector('.fw-banner__content');
        Object.defineProperty(contentEl, 'clientWidth', { configurable: true, get: () => 180 });
        Object.defineProperty(contentEl, 'clientHeight', { configurable: true, get: () => 52 });
        roCallback();

        bannerRef.destroy();
        expect(cancelSpy).toHaveBeenCalled();
        expect(disconnectSpy).toHaveBeenCalled();
        expect(() => roCallback()).not.toThrow();
      } finally {
        globalThis.ResizeObserver = origRO;
      }
    });
  });

  describe('3. Link & ShapedLink', () => {
    it('enforces >= 44px touch target height on ShapedLink and includes focus-visible + ellipsis in link.css', () => {
      const linkCss = readCss('../Components/Link/link.css');
      expect(linkCss).toMatch(/\.fw-link:focus-visible\s*\{[^}]*outline:/s);
      expect(linkCss).toMatch(/\.fw-link\.fw-shape--svg:focus-visible\s*\{[^}]*outline:\s*none/s);
      expect(linkCss).toMatch(
        /\.fw-link__content\s+\.fw-content-text\s*\{[^}]*overflow:\s*hidden;\s*text-overflow:\s*ellipsis/s
      );

      const autoLink = UI.createLink('pill', {
        href: '/pricing',
        content: 'Pricing',
        dimensions: { width: 'auto', height: 'auto' },
      });
      expect(parseFloat(autoLink.getElement().style.height)).toBeGreaterThanOrEqual(44);
      autoLink.destroy();

      const shortLink = UI.createLink('rectangle', {
        href: '/short',
        content: 'Go',
        dimensions: { width: 80, height: 24 },
      });
      expect(parseFloat(shortLink.getElement().style.height)).toBeGreaterThanOrEqual(44);
      shortLink.destroy();
    });

    it('supports setShape("hexagon") -> setShape("pill") -> setFill() in-place, adoption sizing/content, and destroy cleanup', () => {
      vi.useFakeTimers();
      const roCallbacks = [];
      const disconnectSpy = vi.fn();
      const origRO = globalThis.ResizeObserver;
      globalThis.ResizeObserver = class MockRO {
        constructor(cb) {
          roCallbacks.push(cb);
        }
        observe() {}
        disconnect() {
          disconnectSpy();
        }
      };
      const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
      const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');

      try {
        // Adopted ShapedLink preserves explicit dimensions (140px x 48px, NOT 100%)
        const adoptedShapedA = document.createElement('a');
        adoptedShapedA.id = 'adopted-shaped-a';
        adoptedShapedA.href = '/shaped';
        adoptedShapedA.textContent = 'Shaped Nav';
        document.body.appendChild(adoptedShapedA);

        const adoptedShapedRef = UI.createLink('pill', {
          element: '#adopted-shaped-a',
          dimensions: { width: 140, height: 48 },
        });
        expect(adoptedShapedRef.getElement()).toBe(adoptedShapedA);
        expect(adoptedShapedA.style.width).toBe('140px');
        expect(adoptedShapedA.style.height).toBe('48px');
        adoptedShapedRef.destroy();

        // Adopted raw Link replaces text cleanly on setContent and preserves DOM on invalid setContent
        const adoptedRawA = document.createElement('a');
        adoptedRawA.id = 'adopted-raw-a';
        adoptedRawA.href = '/raw';
        adoptedRawA.textContent = 'Nav Link';
        document.body.appendChild(adoptedRawA);

        const adoptedRawRef = UI.createLink('default', { element: '#adopted-raw-a' });
        adoptedRawRef.setContent('Updated Text');
        expect(adoptedRawA.textContent).toBe('Updated Text');

        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const badInnerA = document.createElement('a');
        badInnerA.href = '#bad';
        badInnerA.textContent = 'Bad';
        adoptedRawRef.setContent(badInnerA);
        expect(adoptedRawA.textContent).toBe('Updated Text');
        expect(adoptedRawA.querySelector('a')).toBeNull();
        expect(errSpy).toHaveBeenCalled();
        errSpy.mockRestore();
        adoptedRawRef.destroy();

        // ShapedLink live setShape('hexagon') -> setShape('pill') -> setFill('#dc2626') -> destroy()
        const ref = UI.createLink('pill', {
          href: '/docs',
          content: 'Docs',
          fill: '#2563eb',
          stroke: { colors: '#93c5fd', widths: 2 },
        });
        const el = ref.getElement();
        const linkRoCb = roCallbacks[roCallbacks.length - 1];
        expect(el.classList.contains('fw-shape--css')).toBe(true);

        // Initial rAF from validateAndRenderShapeHost clears _lastSurfaceW and re-renders
        vi.advanceTimersByTime(20);

        ref.setShape('hexagon');
        expect(ref.getElement()).toBe(el);
        expect(el.classList.contains('fw-link--hexagon')).toBe(true);
        expect(el.classList.contains('fw-shape--svg')).toBe(true);
        expect(el.querySelector('svg.fw-shape__svg')).not.toBeNull();

        ref.setShape('pill');
        ref.setFill('#dc2626');
        expect(el.classList.contains('fw-link--pill')).toBe(true);
        expect(el.classList.contains('fw-shape--css')).toBe(true);
        expect(el.style.background).toContain('rgb(220, 38, 38)');

        // Trigger ResizeObserver rAF then destroy before rAF runs -> cancels _resizeRafId & disconnects
        Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => 140 });
        Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 48 });
        linkRoCb();
        ref.destroy();
        expect(cancelSpy).toHaveBeenCalled();
        expect(disconnectSpy).toHaveBeenCalled();

        // Post-destroy RO callback is a safe no-op
        const rafCountAfterDestroy = rafSpy.mock.calls.length;
        expect(() => linkRoCb()).not.toThrow();
        expect(rafSpy.mock.calls.length).toBe(rafCountAfterDestroy);
      } finally {
        globalThis.ResizeObserver = origRO;
      }
    });

    it('rejects nested <a> Nodes, arrays, shape configs, Link refs, and { component: "link" } inside Link/ShapedLink while allowing <a> inside role="link" Card', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const nativeAnchor = document.createElement('a');
      nativeAnchor.href = '#inner';
      nativeAnchor.textContent = 'Inner';

      expect(UI.createLink('default', { href: '/outer', content: nativeAnchor })).toBeNull();
      expect(UI.createLink('pill', { href: '/outer', content: nativeAnchor })).toBeNull();
      expect(UI.createLink('default', { href: '/outer', content: ['Text', nativeAnchor] })).toBeNull();
      expect(
        UI.createLink('pill', {
          href: '/outer',
          content: { shape: 'circle', content: nativeAnchor },
        })
      ).toBeNull();

      const innerRef = UI.createLink('default', { href: '/inner', content: 'Inner Ref' });
      expect(UI.createLink('default', { href: '/outer', content: innerRef })).toBeNull();
      innerRef.destroy();

      expect(
        UI.createLink('default', {
          href: '/outer',
          content: [{ component: 'link', variant: 'default', href: '/nested', content: 'Nested' }],
        })
      ).toBeNull();

      // setContent() also rejects nested <a> without mounting it on both Link and ShapedLink
      const validRef = UI.createLink('default', { href: '/valid', content: 'Valid' });
      validRef.setContent(nativeAnchor);
      expect(validRef.getElement().querySelector('a')).toBeNull();
      expect(validRef.getElement().textContent).toContain('Valid');
      validRef.destroy();

      const shapedRef = UI.createLink('pill', { href: '/shaped-valid', content: 'Shaped Valid' });
      shapedRef.setContent(nativeAnchor);
      expect(shapedRef.getElement().querySelector('a')).toBeNull();
      expect(shapedRef.getElement().textContent).toContain('Shaped Valid');
      shapedRef.destroy();

      expect(errSpy).toHaveBeenCalledTimes(8);
      errSpy.mockRestore();

      // Card with href (<div role="link">) still permits nested <a>
      const nestedLink = UI.createLink('default', { href: '/inside-card', content: 'Read more' });
      const cardEl = UI.createCard('rectangle', {
        href: '/card-link',
        content: [
          'Card summary',
          nestedLink,
        ],
      });
      expect(cardEl).not.toBeNull();
      expect(cardEl.getAttribute('role')).toBe('link');
      expect(cardEl.querySelector('a[href="/inside-card"]')).not.toBeNull();
      nestedLink.destroy();
    });
  });

  describe('4. Image & ShapedImage', () => {
    it('disables safePadding, syncs inner borderRadius in CSS mode, applies clip-path in SVG mode, and updates via setSrc in-place', () => {
      // Rectangle CSS mode with cornerRadius and border width
      const rectRef = UI.createImage('rectangle', {
        src: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>',
        alt: 'Rect',
        dimensions: { width: 180, height: 110 },
        shape: { cornerRadius: 12 },
        stroke: { colors: '#38bdf8', widths: 4 },
      });
      const rectHost = rectRef.getElement();
      const rectWrap = rectHost.querySelector('.fw-image__content');
      const rectImg = rectRef.getImageElement();
      expect(rectWrap.style.padding).toBe('0px');
      expect(rectWrap.style.borderRadius).toBe('8px');
      expect(rectImg.style.borderRadius).toBe('12px');
      rectRef.destroy();

      // Array cornerRadius clamping
      const asymRef = UI.createImage('rectangle', {
        src: '/asym.png',
        alt: 'Asym',
        dimensions: { width: 160, height: 100 },
        shape: { cornerRadius: [16, 10, 6, 2] },
        stroke: { colors: '#38bdf8', widths: 4 },
      });
      expect(asymRef.getElement().querySelector('.fw-image__content').style.borderRadius).toBe(
        '12px 6px 2px 0px'
      );
      asymRef.destroy();

      // Circle & pill CSS mode
      const pillRef = UI.createImage('pill', {
        src: '/pill.png',
        alt: 'Pill',
        dimensions: { width: 220, height: 80 },
        stroke: { colors: '#38bdf8', widths: 4 },
      });
      expect(pillRef.getElement().querySelector('.fw-image__content').style.borderRadius).toBe('9999px');
      expect(pillRef.getImageElement().style.borderRadius).toBe('9999px');
      pillRef.destroy();

      // Hexagon SVG mode clip-path + in-place setSrc
      const hexRef = UI.createImage('hexagon', {
        src: '/hex-1.png',
        alt: 'Hex',
        dimensions: { width: 140, height: 110 },
        stroke: { colors: '#38bdf8', widths: 3 },
      });
      const hexHost = hexRef.getElement();
      const hexWrap = hexHost.querySelector('.fw-image__content');
      const hexImg = hexRef.getImageElement();
      expect(hexWrap.style.padding).toBe('0px');
      expect(hexWrap.style.clipPath).toMatch(/^path\(['"]M/);
      expect(hexImg.style.clipPath).toMatch(/^path\(['"]M/);

      hexRef.setSrc('/hex-2.png');
      expect(hexRef.getElement()).toBe(hexHost);
      expect(hexRef.getImageElement()).toBe(hexImg);
      expect(hexImg.getAttribute('src')).toBe('/hex-2.png');
      hexRef.destroy();
    });
  });
});
