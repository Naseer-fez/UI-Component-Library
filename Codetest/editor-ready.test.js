// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { UI, COMPONENT_STYLESHEETS, Shape, Identifiers } from '../UI.js';
import { Gateway } from '../Components/Core/Gateway.js';
import { applyTypographyStyles } from '../Components/Core/InteractiveBehaviour.js';

const FRAMEWORK_ROOT = path.resolve(process.cwd(), '..');

function readFrameworkFile(relPath) {
  return fs.readFileSync(path.join(FRAMEWORK_ROOT, relPath), 'utf8');
}

function mockMatchMedia(reducedMotion = false) {
  const orig = window.matchMedia;
  window.matchMedia = vi.fn((query) => ({
    matches: reducedMotion && String(query).includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  return () => {
    window.matchMedia = orig;
  };
}

describe('Editor-Ready & Engine-2-Ready Acceptance Suite (R1–R4)', () => {
  const ALL_32_WIDGETS = [
    ['Button', 'rectangle', { content: 'Btn' }],
    ['Text', 'default', { content: 'Txt' }],
    ['Card', 'rectangle', { content: 'Crd' }],
    ['Banner', 'success', { content: 'Bnr' }],
    ['Input', 'rectangle', { placeholder: 'In' }],
    ['Textarea', 'rectangle', { placeholder: 'Ta' }],
    ['Select', 'rectangle', { options: ['One'] }],
    ['Checkbox', 'rectangle', { label: 'Chk' }],
    ['Radio', 'rectangle', { label: 'Rad' }],
    ['Form', 'default', {}],
    ['Dialog', 'default', { content: 'Dlg' }],
    ['Accordion', 'default', { summary: 'Sum', content: 'Body' }],
    ['Video', 'default', { src: 'v.mp4' }],
    ['Audio', 'default', { src: 'a.mp3' }],
    ['Canvas', 'default', { width: 100, height: 50 }],
    ['Progress', 'default', { value: 10, max: 100 }],
    ['Meter', 'default', { value: 50, min: 0, max: 100 }],
    ['Nav', 'default', { content: 'Nav' }],
    ['Header', 'default', { content: 'Hdr' }],
    ['Main', 'default', { content: 'Main' }],
    ['Section', 'default', { content: 'Sec' }],
    ['Footer', 'default', { content: 'Ftr' }],
    ['Table', 'rectangle', { data: [['A']] }],
    ['Row', 'default', {}],
    ['Column', 'default', {}],
    ['Link', 'default', { href: '#x', content: 'Lnk' }],
    ['Image', 'default', { src: 'img.png', alt: 'Img' }],
    ['List', 'default', { items: ['Item'] }],
    ['Grid', 'default', { columns: 2 }],
    ['Stack', 'default', {}],
    ['Dynamic', 'default', { views: { a: { component: 'text', content: 'A' } } }],
    ['Loader', 'spinner', { label: 'Load' }],
  ];

  const SHAPED_WIDGET_VARIANTS = [
    ['Dialog', 'rectangle', { content: 'Dlg' }],
    ['Accordion', 'rectangle', { summary: 'Sum', content: 'Body' }],
    ['Video', 'rectangle', { src: 'v.mp4' }],
    ['Audio', 'rectangle', { src: 'a.mp3' }],
    ['Canvas', 'rectangle', { width: 100, height: 50 }],
    ['Progress', 'pill', { value: 10, max: 100 }],
    ['Meter', 'rectangle', { value: 50, min: 0, max: 100 }],
    ['Nav', 'rectangle', { content: 'Nav' }],
    ['Header', 'rectangle', { content: 'Hdr' }],
    ['Main', 'rectangle', { content: 'Main' }],
    ['Section', 'rectangle', { content: 'Sec' }],
    ['Footer', 'rectangle', { content: 'Ftr' }],
    ['Link', 'pill', { href: '#x', content: 'Lnk' }],
    ['Image', 'rectangle', { src: 'img.png', alt: 'Img' }],
    ['List', 'rectangle', { items: ['Item'] }],
  ];
  beforeEach(() => {
    document.body.innerHTML = '';
    document.body.className = '';
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
    document.body.className = '';
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
  });

  // =========================================================================
  // 1. Grid (UI.createGrid)
  // =========================================================================
  describe('1. Grid (UI.createGrid)', () => {
    it('supports numeric columns, CSS track strings, rows, gaps, padding variants, alignment, overflow, order, flexShrink, and dimensions', () => {
      const gridNum = UI.createGrid({
        columns: 3,
        rows: 2,
        gap: 12,
        rowGap: 8,
        columnGap: '1rem',
        padding: 16,
        alignItems: 'center',
        justifyContent: 'between',
        justifyItems: 'stretch',
        overflow: 'hidden',
        order: 2,
        flexShrink: 0,
        dimensions: { width: 480, minHeight: 120, maxWidth: '100%' },
        'data-grid': 'main',
        'aria-label': 'Dashboard Grid',
      });

      const el1 = gridNum.getElement();
      expect(el1.classList.contains('fw-grid')).toBe(true);
      expect(el1.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
      expect(el1.style.gridTemplateRows).toBe('repeat(2, auto)');
      expect(el1.style.gap).toBe('12px');
      expect(el1.style.rowGap).toBe('8px');
      expect(el1.style.columnGap).toBe('1rem');
      expect(el1.style.padding).toBe('16px');
      expect(el1.style.alignItems).toBe('center');
      expect(el1.style.justifyContent).toBe('space-between');
      expect(el1.style.justifyItems).toBe('stretch');
      expect(el1.style.overflow).toBe('hidden');
      expect(el1.style.order).toBe('2');
      expect(el1.style.flexShrink).toBe('0');
      expect(el1.style.width).toBe('480px');
      expect(el1.style.minHeight).toBe('120px');
      expect(el1.style.maxWidth).toBe('100%');
      expect(el1.getAttribute('data-grid')).toBe('main');
      expect(el1.getAttribute('aria-label')).toBe('Dashboard Grid');

      const gridStr = UI.createGrid({
        columns: '1fr 2fr',
        rows: 'auto 1fr',
        padding: { top: 4, right: '1rem', bottom: 8, left: 12 },
        overflow: { x: 'auto', y: 'hidden' },
      });
      const el2 = gridStr.getElement();
      expect(el2.style.gridTemplateColumns).toBe('1fr 2fr');
      expect(el2.style.gridTemplateRows).toBe('auto 1fr');
      expect(el2.style.paddingTop).toBe('4px');
      expect(el2.style.paddingRight).toBe('1rem');
      expect(el2.style.paddingBottom).toBe('8px');
      expect(el2.style.paddingLeft).toBe('12px');
      expect(el2.style.overflowX).toBe('auto');
      expect(el2.style.overflowY).toBe('hidden');

      const gridPadStr = UI.createGrid({ padding: '8px 16px' });
      expect(gridPadStr.getElement().style.padding).toBe('8px 16px');

      gridNum.destroy();
      gridStr.destroy();
      gridPadStr.destroy();
    });

    it('mounts initial children, supports append/clear/getChildren/setLayout, and idempotent destroy()', () => {
      const node = document.createElement('div');
      node.textContent = 'Node child';
      const btnRef = UI.createButton('pill', { content: 'Ref child', reference: false, autoAppend: false });

      const grid = UI.createGrid({
        columns: 2,
        children: [node, btnRef, { component: 'text', variant: 'default', tag: 'p', content: 'Config child' }],
      });

      expect(grid.count()).toBe(3);
      expect(grid.getChildren()).toHaveLength(3);
      expect(grid.getElement().children.length).toBe(3);

      grid.setLayout({ columns: 4, gap: 20, padding: { top: 10, left: 10 } });
      expect(grid.getElement().style.gridTemplateColumns).toBe('repeat(4, minmax(0, 1fr))');
      expect(grid.getElement().style.gap).toBe('20px');
      expect(grid.getElement().style.paddingTop).toBe('10px');

      const extra = document.createElement('span');
      extra.textContent = 'Extra';
      grid.append(extra, 'Text item');
      expect(grid.count()).toBe(5);

      grid.clear();
      expect(grid.count()).toBe(0);
      expect(grid.getChildren()).toEqual([]);
      expect(grid.getElement().children.length).toBe(0);

      grid.destroy();
      grid.destroy();
      btnRef.destroy();
    });

    it('fails cleanly on invalid columns/rows and rolls back owned children on invalid child entry', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(UI.createGrid({ columns: 0 })).toBeNull();
      expect(UI.createGrid({ columns: -2 })).toBeNull();
      expect(UI.createGrid({ columns: '' })).toBeNull();
      expect(UI.createGrid({ rows: 0 })).toBeNull();
      expect(UI.createGrid({ rows: '   ' })).toBeNull();

      // Valid child followed by invalid child should roll back and return null
      const before = document.body.children.length;
      const badGrid = UI.createGrid({
        columns: 2,
        children: [{ component: 'text', content: 'First' }, false],
      });
      expect(badGrid).toBeNull();
      expect(document.body.children.length).toBe(before);
      expect(errSpy).toHaveBeenCalled();
    });
  });

  // =========================================================================
  // 2. Stack (UI.createStack)
  // =========================================================================
  describe('2. Stack (UI.createStack)', () => {
    it('supports container layout options, pinEdges (boolean/number/string), zIndex, append(item, layerOpts), variadic append, clear, getChildren, and idempotent destroy()', () => {
      const stack = UI.createStack({
        gap: 8,
        padding: { top: 6, right: 10, bottom: 6, left: 10 },
        alignHorizontal: 'right',
        alignVertical: 'bottom',
        overflow: 'visible',
        'data-stack': 'overlay',
        'aria-label': 'Card Overlay Stack',
        children: [
          { component: 'text', content: 'Base Layer', zIndex: 1 },
          {
            component: 'button',
            variant: 'pill',
            content: 'Pinned Badge',
            pinEdges: { top: true, right: 12, bottom: '1rem', left: false },
            zIndex: 10,
          },
        ],
      });

      const el = stack.getElement();
      expect(el.classList.contains('fw-stack')).toBe(true);
      expect(el.style.gap).toBe('8px');
      expect(el.style.paddingTop).toBe('6px');
      expect(el.style.justifyItems).toBe('end');
      expect(el.style.alignItems).toBe('end');
      expect(el.style.overflow).toBe('visible');
      expect(el.getAttribute('data-stack')).toBe('overlay');
      expect(el.getAttribute('aria-label')).toBe('Card Overlay Stack');

      const [baseEl, pinnedEl] = Array.from(el.children);
      expect(baseEl.classList.contains('fw-stack__item--layered')).toBe(true);
      expect(baseEl.style.zIndex).toBe('1');
      expect(pinnedEl.classList.contains('fw-stack__item--pinned')).toBe(true);
      expect(pinnedEl.style.position).toBe('absolute');
      expect(pinnedEl.style.top).toBe('0px');
      expect(pinnedEl.style.right).toBe('12px');
      expect(pinnedEl.style.bottom).toBe('1rem');
      expect(pinnedEl.style.left).toBe('');
      expect(pinnedEl.style.zIndex).toBe('10');

      const badgeNode = document.createElement('span');
      badgeNode.textContent = 'New';
      stack.append(badgeNode, { pinEdges: { bottom: 4, left: 4 }, zIndex: 20 });
      expect(badgeNode.style.position).toBe('absolute');
      expect(badgeNode.style.bottom).toBe('4px');
      expect(badgeNode.style.left).toBe('4px');
      expect(badgeNode.style.zIndex).toBe('20');

      const extra1 = document.createElement('div');
      const extra2 = document.createElement('div');
      stack.append(extra1, extra2);
      expect(stack.getChildren()).toHaveLength(5);

      stack.clear();
      expect(stack.getChildren()).toHaveLength(0);
      expect(el.children.length).toBe(0);

      stack.destroy();
      stack.destroy();
    });
  });

  // =========================================================================
  // 3. Dynamic (UI.createDynamic)
  // =========================================================================
  describe('3. Dynamic (UI.createDynamic)', () => {
    it('falls back to Object.keys(views)[0] when defaultView omitted and preserves inactive view DOM & input values across switches', () => {
      const nodeView = document.createElement('div');
      const inputEl = document.createElement('input');
      inputEl.value = 'unsaved-draft';
      nodeView.appendChild(inputEl);

      const refView = UI.createText('default', { tag: 'p', content: 'Loading...', reference: false, autoAppend: false });
      const viewChangeSpy = vi.fn();
      const customEvents = [];

      const dyn = UI.createDynamic({
        views: {
          idle: nodeView,
          loading: refView,
          error: { component: 'text', variant: 'default', tag: 'p', content: 'Failed!' },
        },
        onViewChange: viewChangeSpy,
      });

      const dynEl = dyn.getElement();
      dynEl.addEventListener('fw:viewchange', (e) => customEvents.push(e.detail));

      expect(dyn.getCurrentView()).toBe('idle');
      expect(nodeView.getAttribute('aria-hidden')).toBe('false');
      expect(nodeView.hidden).toBe(false);
      expect(refView.getElement().getAttribute('aria-hidden')).toBe('true');
      expect(refView.getElement().hidden).toBe(true);

      expect(dyn.switchView('loading')).toBe(true);
      expect(dyn.getCurrentView()).toBe('loading');
      expect(nodeView.getAttribute('aria-hidden')).toBe('true');
      expect(nodeView.hidden).toBe(true);
      expect(refView.getElement().getAttribute('aria-hidden')).toBe('false');
      expect(refView.getElement().hidden).toBe(false);
      // Inactive view DOM and input state preserved
      expect(dynEl.contains(nodeView)).toBe(true);
      expect(inputEl.value).toBe('unsaved-draft');

      // Alias setState()
      expect(dyn.setState('error')).toBe(true);
      expect(dyn.getCurrentView()).toBe('error');

      // Switch back to idle
      expect(dyn.switchView('idle')).toBe(true);
      expect(inputEl.value).toBe('unsaved-draft');
      expect(viewChangeSpy).toHaveBeenCalledTimes(3);
      expect(viewChangeSpy.mock.calls[0][0]).toBe('loading');
      expect(viewChangeSpy.mock.calls[0][1]).toBe('idle');
      expect(customEvents).toEqual([
        { view: 'loading', prevView: 'idle' },
        { view: 'error', prevView: 'loading' },
        { view: 'idle', prevView: 'error' },
      ]);

      dyn.destroy();
    });

    it('rejects invalid defaultView and invalid transition presets', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(
        UI.createDynamic({
          defaultView: 'missing',
          views: { a: { component: 'text', content: 'A' } },
        })
      ).toBeNull();
      expect(
        UI.createDynamic({
          transition: 'explode',
          views: { a: { component: 'text', content: 'A' } },
        })
      ).toBeNull();
      expect(errSpy).toHaveBeenCalled();
    });

    it('applies transition classes normally, suppresses them under prefers-reduced-motion, supports show/hide/toggle, and destroy() tears down ALL views & timers', () => {
      vi.useFakeTimers();

      const restoreMotionOff = mockMatchMedia(false);
      const childViewRef = UI.createButton('pill', {
        content: 'Inactive Btn',
        reference: false,
        autoAppend: false,
      });
      const childDestroySpy = vi.spyOn(childViewRef, 'destroy');

      const dyn = UI.createDynamic({
        defaultView: 'first',
        transition: { preset: 'fade', durationMs: 200, easing: 'ease-out' },
        views: {
          first: { component: 'text', content: 'First' },
          second: childViewRef,
        },
      });

      const secondEl = childViewRef.getElement();
      dyn.switchView('second');
      expect(secondEl.classList.contains('fw-dynamic--anim-fade')).toBe(true);
      expect(secondEl.style.getPropertyValue('--fw-dynamic-duration')).toBe('200ms');

      vi.advanceTimersByTime(210);
      expect(secondEl.classList.contains('fw-dynamic--anim-fade')).toBe(false);
      restoreMotionOff();

      // Reduced motion suppresses animation class
      const restoreMotionOn = mockMatchMedia(true);
      dyn.switchView('first');
      const firstEl = dyn.getView('first').getElement();
      expect(firstEl.classList.contains('fw-dynamic--anim-fade')).toBe(false);
      restoreMotionOn();

      // show / hide / toggle
      dyn.hide();
      expect(dyn.getElement().hidden).toBe(true);
      expect(dyn.getElement().style.display).toBe('none');
      dyn.show();
      expect(dyn.getElement().hidden).toBe(false);
      expect(dyn.getElement().style.display).not.toBe('none');
      dyn.toggle();
      expect(dyn.getElement().hidden).toBe(true);
      dyn.toggle();
      expect(dyn.getElement().hidden).toBe(false);

      // Start an in-flight transition timer then destroy() immediately
      const restoreMotionAgain = mockMatchMedia(false);
      dyn.switchView('second');
      dyn.switchView('first');
      dyn.destroy();
      // Inactive view ref (childViewRef) MUST also be destroyed
      expect(childDestroySpy).toHaveBeenCalledTimes(1);
      // Idempotent second destroy
      dyn.destroy();
      expect(childDestroySpy).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(500);
      restoreMotionAgain();
    });
  });

  // =========================================================================
  // 4. Loader (UI.createLoader)
  // =========================================================================
  describe('4. Loader (UI.createLoader)', () => {
    it('sets ARIA live-region attributes, supports spinner/dots/bar variants, sizes, XSS-safe labels, determinate bar, themes, and reference setters', () => {
      const payload = '<script>window.__xss=1</script><b>Bold</b>';
      const loader = UI.createLoader('spinner', {
        size: 'lg',
        label: payload,
        ariaLabel: 'Saving record',
        color: '#ef4444',
        theme: 'dark',
        reference: false,
      });

      const el = loader.getElement();
      expect(el.getAttribute('role')).toBe('status');
      expect(el.getAttribute('aria-live')).toBe('polite');
      expect(el.getAttribute('aria-busy')).toBe('true');
      expect(el.getAttribute('aria-label')).toBe('Saving record');
      expect(el.classList.contains('fw-loader--spinner')).toBe(true);
      expect(el.classList.contains('fw-loader--lg')).toBe(true);
      expect(el.getAttribute('data-theme')).toBe('dark');
      expect(el.style.getPropertyValue('--fw-loader-color')).toBe('#ef4444');

      // XSS safety: literal textContent, zero injected child elements
      const labelEl = el.querySelector('.fw-loader__label');
      expect(labelEl.textContent).toBe(payload);
      expect(labelEl.querySelector('script')).toBeNull();
      expect(labelEl.querySelector('b')).toBeNull();

      // Switch to dots
      loader.setVariant('dots');
      expect(el.classList.contains('fw-loader--dots')).toBe(true);
      expect(el.querySelectorAll('.fw-loader__dot')).toHaveLength(3);

      // Switch to determinate bar + numeric px size + light theme
      loader.setVariant('bar');
      loader.setSize(42);
      loader.setTheme('light');
      loader.setIndeterminate(false);
      loader.setValue(30);
      loader.setLabel('30%');
      loader.setColor('#10b981');

      expect(el.style.getPropertyValue('--fw-loader-size')).toBe('42px');
      expect(el.getAttribute('data-theme')).toBe('light');
      expect(el.getAttribute('aria-valuenow')).toBe('30');
      expect(el.getAttribute('aria-valuemax')).toBe('100');
      expect(el.querySelector('.fw-loader__bar-fill').style.width).toBe('30%');
      expect(labelEl.textContent).toBe('30%');
      expect(el.style.getPropertyValue('--fw-loader-color')).toBe('#10b981');

      const barLoader = UI.createLoader('bar', {
        indeterminate: false,
        value: 2,
        max: 4,
        reference: false,
      });
      expect(barLoader.getElement().querySelector('.fw-loader__bar-fill').style.width).toBe('50%');

      loader.destroy();
      barLoader.destroy();
    });

    it('declares @media (prefers-reduced-motion: reduce) inside @layer framework in loader.css', () => {
      const loaderCss = readFrameworkFile('Components/Status/loader.css');
      expect(loaderCss).toMatch(/@layer\s+framework\s*\{/);
      expect(loaderCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    });
  });

  // =========================================================================
  // 5. Gateway.js & 32 Widgets
  // =========================================================================
  describe('5. Gateway.js, 32 Widgets & Stylesheets', () => {
    it('supports autoAppend: false and target (Element & CSS selector) without hijacking attributes.target, and destroys instance on missing selector', () => {
      const unmounted = UI.createButton('pill', { content: 'Detached' }, { autoAppend: false });
      expect(unmounted).toBeInstanceOf(HTMLElement);
      expect(document.body.contains(unmounted)).toBe(false);

      const host = document.createElement('div');
      host.id = 'mount-host';
      document.body.appendChild(host);

      const viaEl = UI.createText('default', { tag: 'p', content: 'Via Element' }, { target: host });
      expect(host.contains(viaEl)).toBe(true);

      const viaSelector = UI.createLoader('spinner', { label: 'Loading' }, { target: '#mount-host' });
      expect(host.contains(viaSelector)).toBe(true);

      // Missing target selector must log error, destroy instance, and return null
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const missingTarget = UI.createCard('rectangle', { content: 'Orphan' }, { target: '#does-not-exist' });
      expect(missingTarget).toBeNull();
      expect(errSpy).toHaveBeenCalled();

      // attributes.target for link (_blank) and existing element adoption must NOT be hijacked
      const linkEl = UI.createLink('default', {
        href: 'https://example.com',
        target: '_blank',
        content: 'External',
        reference: true,
      });
      expect(linkEl.getAttribute('target')).toBe('_blank');

      const existingBtn = document.createElement('button');
      existingBtn.id = 'adopt-me';
      host.appendChild(existingBtn);
      const adoptedBtn = UI.createButton('rectangle', { target: '#adopt-me', content: 'Adopted' });
      expect(adoptedBtn).toBe(existingBtn);
      expect(host.contains(adoptedBtn)).toBe(true);
    });

    it('forwards options across resolveDelegate (UI.createInput with type: textarea / select)', () => {
      const taEl = UI.createInput(
        'rectangle',
        { type: 'textarea', placeholder: 'Notes' },
        { autoAppend: false }
      );
      expect(taEl).toBeInstanceOf(HTMLElement);
      expect(taEl.querySelector('textarea')).not.toBeNull();
      expect(document.body.contains(taEl)).toBe(false);

      const host = document.createElement('div');
      host.id = 'delegate-host';
      document.body.appendChild(host);
      const selRef = UI.createInput(
        { type: 'select', options: ['A', 'B'], reference: false },
        { target: '#delegate-host' }
      );
      expect(typeof selRef.getElement).toBe('function');
      expect(selRef.getElement().querySelector('select')).not.toBeNull();
      expect(host.contains(selRef.getElement())).toBe(true);
      selRef.destroy();
    });

    it('returns a valid ComponentReference across all 32 widgets when reference: false', () => {
      expect(ALL_32_WIDGETS).toHaveLength(32);
      for (const [name, variant, attrs] of ALL_32_WIDGETS) {
        const ref = UI[`create${name}`](variant, { ...attrs, reference: false });
        expect(ref, `${name} should return ComponentReference`).not.toBeNull();
        expect(typeof ref.getElement, `${name}.getElement`).toBe('function');
        expect(typeof ref.show, `${name}.show`).toBe('function');
        expect(typeof ref.hide, `${name}.hide`).toBe('function');
        expect(typeof ref.setVisible, `${name}.setVisible`).toBe('function');
        expect(typeof ref.setDisabled, `${name}.setDisabled`).toBe('function');
        expect(typeof ref.setInvalid, `${name}.setInvalid`).toBe('function');
        expect(typeof ref.setAttributes, `${name}.setAttributes`).toBe('function');
        expect(typeof ref.destroy, `${name}.destroy`).toBe('function');
        expect(ref.getElement()).toBeInstanceOf(HTMLElement);
        ref.destroy();
      }
    });

    it('registers grid.css, stack.css, dynamic.css, loader.css in COMPONENT_STYLESHEETS and wraps all CSS files in @layer framework', () => {
      expect(COMPONENT_STYLESHEETS).toContain('./Components/Layout/grid.css');
      expect(COMPONENT_STYLESHEETS).toContain('./Components/Layout/stack.css');
      expect(COMPONENT_STYLESHEETS).toContain('./Components/Layout/dynamic.css');
      expect(COMPONENT_STYLESHEETS).toContain('./Components/Status/loader.css');

      for (const relCss of COMPONENT_STYLESHEETS) {
        const cssText = readFrameworkFile(relCss.replace(/^\.\//, ''));
        expect(cssText, `${relCss} must wrap rules inside @layer framework`).toMatch(
          /@layer\s+framework\s*\{/
        );
      }
    });
  });

  // =========================================================================
  // 6. Shape.js Neutral Defaults, 6 Interaction States & Safe Padding
  // =========================================================================
  describe('6. Shape.js Neutral Defaults, 6 States & Safe Padding', () => {
    it('keeps Button #2563eb default while Input/Textarea/Select/Checkbox/Radio/Table/Card/Dialog use light/dark neutral defaults and preserve explicit fill', async () => {
      const btn = UI.createButton('rectangle', { content: 'Primary', dimensions: { width: 140, height: 44 } });
      expect(btn.style.background).toContain('rgb(37, 99, 235)');

      const neutralFactories = [
        () => UI.createInput('rectangle', { placeholder: 'Name', dimensions: { width: 200, height: 44 }, reference: false }),
        () => UI.createTextarea('rectangle', { placeholder: 'Bio', dimensions: { width: 200, height: 80 }, reference: false }),
        () => UI.createSelect('rectangle', { options: ['A'], dimensions: { width: 200, height: 44 }, reference: false }),
        () => UI.createCheckbox('rectangle', { label: 'Agree', dimensions: { width: 160, height: 44 }, reference: false }),
        () => UI.createRadio('rectangle', { label: 'Choice', dimensions: { width: 160, height: 44 }, reference: false }),
        () => UI.createTable('rectangle', { data: [['X']], dimensions: { width: 220, height: 90 } }),
        () => UI.createCard('rectangle', { content: 'Card', dimensions: { width: 200, height: 100 }, reference: false }),
        () => UI.createDialog('rectangle', { content: 'Dialog', dimensions: { width: 240, height: 120 }, reference: false }),
      ];

      const refs = neutralFactories.map((fn) => fn());
      for (const ref of refs) {
        const el = ref.getElement();
        expect(el.style.background).toContain('rgb(255, 255, 255)');
        expect(el.style.borderColor).toBe('rgb(203, 213, 225)');
      }

      // Toggle dark theme -> MutationObserver dynamically switches neutral surfaces to #1e293b / #334155
      document.documentElement.setAttribute('data-theme', 'dark');
      await Promise.resolve();
      for (const ref of refs) {
        const el = ref.getElement();
        expect(el.style.background).toContain('rgb(30, 41, 59)');
        expect(el.style.borderColor).toBe('rgb(51, 65, 85)');
        ref.destroy();
      }

      // Explicit fill override & Card borderless behavior when fill set and stroke omitted
      const customInput = UI.createInput('rectangle', {
        fill: '#fef3c7',
        dimensions: { width: 200, height: 44 },
      });
      expect(customInput.style.background).toContain('rgb(254, 243, 199)');

      const customCard = UI.createCard('rectangle', {
        fill: '#6d2d2d',
        dimensions: { width: 200, height: 100 },
      });
      expect(customCard.style.background).toContain('rgb(109, 45, 45)');
      expect(customCard.style.border).toBe('');
    });

    it('supports all 6 interaction states (hover, active, selected, focus, disabled, invalid) in Shape.getEffectiveVisuals() and shaped hosts', () => {
      const shape = new Shape({ defaultFill: 'neutral', defaultStroke: 'neutral' });
      const states = {
        hover: { fill: '#f1f5f9', stroke: { colors: '#94a3b8' } },
        active: { fill: '#e2e8f0' },
        selected: { fill: '#dbeafe', stroke: { colors: '#2563eb', widths: 2 } },
        focus: { stroke: { colors: '#38bdf8', widths: 2 }, shadow: '0 0 0 3px rgba(56,189,248,0.3)' },
        invalid: { stroke: { colors: '#ef4444', widths: 2 } },
        disabled: { fill: '#f8fafc', stroke: { colors: '#e2e8f0' } },
      };

      expect(shape.getEffectiveVisuals({ interactionState: 'hover', states }).fill.color).toBe('#f1f5f9');
      expect(shape.getEffectiveVisuals({ interactionState: 'active', states }).fill.color).toBe('#e2e8f0');
      expect(shape.getEffectiveVisuals({ isSelected: true, states }).fill.color).toBe('#dbeafe');
      expect(shape.getEffectiveVisuals({ isFocused: true, states }).stroke.colors[0]).toBe('#38bdf8');
      expect(shape.getEffectiveVisuals({ isInvalid: true, states }).stroke.colors[0]).toBe('#ef4444');
      expect(shape.getEffectiveVisuals({ isDisabled: true, states }).fill.color).toBe('#f8fafc');

      const inputRef = UI.createInput('rectangle', {
        dimensions: { width: 220, height: 44 },
        states: {
          focus: { stroke: { colors: '#38bdf8', widths: 2 } },
          invalid: { stroke: { colors: '#ef4444', widths: 2 } },
          disabled: { fill: '#f1f5f9' },
        },
        reference: false,
      });
      const el = inputRef.getElement();
      const field = inputRef.getInputElement();

      field.dispatchEvent(new FocusEvent('focus'));
      expect(el.style.borderColor).toBe('rgb(56, 189, 248)');

      inputRef.setInvalid(true, 'err-msg');
      expect(el.getAttribute('aria-invalid')).toBe('true');
      expect(field.getAttribute('aria-invalid')).toBe('true');
      expect(field.getAttribute('aria-errormessage')).toBe('err-msg');
      expect(el.style.borderColor).toBe('rgb(239, 68, 68)');

      inputRef.setDisabled(true);
      expect(el.getAttribute('aria-disabled')).toBe('true');
      expect(field.disabled).toBe(true);
      expect(el.style.background).toContain('rgb(241, 245, 249)');
      inputRef.destroy();
    });

    it('honors useSafePadding: false and explicit padding overrides on Card and Dialog', () => {
      const cardNoPad = UI.createCard('rectangle', {
        content: 'Flush',
        useSafePadding: false,
        dimensions: { width: 200, height: 100 },
        reference: false,
      });
      expect(cardNoPad.getElement().querySelector('.fw-card__content').style.padding).toBe('0px');

      const cardCustomPad = UI.createCard('rectangle', {
        content: 'Custom',
        padding: { top: 4, right: 12, bottom: 4, left: 12 },
        dimensions: { width: 200, height: 100 },
        reference: false,
      });
      expect(cardCustomPad.getElement().querySelector('.fw-card__content').style.padding).toBe(
        '4px 12px'
      );

      const dlgNoPad = UI.createDialog('rectangle', {
        content: 'Flush Dialog',
        useSafePadding: false,
        dimensions: { width: 240, height: 120 },
        reference: false,
      });
      expect(dlgNoPad.getElement().querySelector('.fw-dialog__content').style.padding).toBe('0px');

      const dlgCustomPad = UI.createDialog('rectangle', {
        content: 'Padded Dialog',
        padding: 24,
        dimensions: { width: 240, height: 120 },
        reference: false,
      });
      expect(dlgCustomPad.getElement().querySelector('.fw-dialog__content').style.padding).toBe('24px');

      cardNoPad.destroy();
      cardCustomPad.destroy();
      dlgNoPad.destroy();
      dlgCustomPad.destroy();
    });
  });

  // =========================================================================
  // 7. FlexContainer (Row & Column) & Container Parity
  // =========================================================================
  describe('7. FlexContainer & Container Parity', () => {
    it('supports padding, rowGap, columnGap, flexShrink, order, overflow, setDirection, setLayout, and nested grid/stack/dynamic children', () => {
      const row = UI.createRow({
        padding: { top: 8, right: 16, bottom: 8, left: 16 },
        rowGap: 10,
        columnGap: '1.5rem',
        flexShrink: 0,
        order: 3,
        overflow: { x: 'hidden', y: 'auto' },
        children: [
          { component: 'grid', columns: 2, children: ['A', 'B'] },
          { component: 'stack', children: ['Base'] },
          { component: 'dynamic', views: { v1: { component: 'text', content: 'V1' } } },
        ],
      });

      const el = row.getElement();
      expect(el.style.paddingTop).toBe('8px');
      expect(el.style.paddingRight).toBe('16px');
      expect(el.style.rowGap).toBe('10px');
      expect(el.style.columnGap).toBe('1.5rem');
      expect(el.style.flexShrink).toBe('0');
      expect(el.style.order).toBe('3');
      expect(el.style.overflowX).toBe('hidden');
      expect(el.style.overflowY).toBe('auto');

      expect(el.children[0].classList.contains('fw-grid')).toBe(true);
      expect(el.children[0].style.gridTemplateColumns).toBe('repeat(2, minmax(0, 1fr))');
      expect(el.children[1].classList.contains('fw-stack')).toBe(true);
      expect(el.children[2].classList.contains('fw-dynamic')).toBe(true);

      row.setDirection('column');
      expect(el.classList.contains('fw-column')).toBe(true);
      expect(el.classList.contains('fw-row')).toBe(false);
      expect(el.style.flexDirection).toBe('column');

      row.setLayout({ padding: 12, overflow: 'scroll', gap: 6 });
      expect(el.style.padding).toBe('12px');
      expect(el.style.overflow).toBe('scroll');
      expect(el.style.gap).toBe('6px');

      const col = UI.createColumn({ padding: '4px 8px' });
      expect(col.getElement().style.padding).toBe('4px 8px');
      col.setDirection('row');
      expect(col.getElement().classList.contains('fw-row')).toBe(true);

      row.destroy();
      col.destroy();
    });

    it('provides children, append(), clear(), and getChildren() parity on Card, Dialog, and all 5 Landmarks, plus stretched .fw-card__body CSS', () => {
      const cardCss = readFrameworkFile('Components/Card/card.css');
      expect(cardCss).toMatch(/\.fw-card__body\s*\{[^}]*width:\s*100%;[^}]*align-items:\s*stretch;/s);

      const card = UI.createCard('rectangle', {
        children: [{ component: 'text', content: 'Card Child 1' }],
        reference: false,
      });
      expect(card.getChildren()).toHaveLength(1);
      expect(card.getElement().querySelector('.fw-card__body').textContent).toContain('Card Child 1');
      card.append({ component: 'text', content: 'Card Child 2' });
      expect(card.getChildren()).toHaveLength(2);
      card.clear();
      expect(card.getChildren()).toHaveLength(0);
      card.destroy();

      const dialog = UI.createDialog('default', {
        children: [{ component: 'text', content: 'Dlg Child 1' }],
        reference: false,
      });
      expect(dialog.getChildren()).toHaveLength(1);
      dialog.append('Dlg Child 2');
      expect(dialog.getChildren()).toHaveLength(2);
      dialog.clear();
      expect(dialog.getChildren()).toHaveLength(0);
      dialog.destroy();

      for (const landmark of ['Nav', 'Header', 'Main', 'Section', 'Footer']) {
        const ref = UI[`create${landmark}`]('default', {
          children: [{ component: 'text', content: `${landmark} One` }],
          reference: false,
        });
        expect(ref.getChildren()).toHaveLength(1);
        ref.append({ component: 'text', content: `${landmark} Two` });
        expect(ref.getChildren()).toHaveLength(2);
        ref.clear();
        expect(ref.getChildren()).toHaveLength(0);
        ref.destroy();
      }
    });
  });

  // =========================================================================
  // 8. BaseComponent, Events, Typography, Banner, Table & Box-Sizing
  // =========================================================================
  describe('8. BaseComponent, Events, Typography, Banner, Table & Box-Sizing', () => {
    it('passes through data-*/aria-* (with htmlAttributes precedence), exposes show/hide/toggle/setVisible/setDisabled/setInvalid/setAttributes, and enforces idempotent destroy()', () => {
      const ref = UI.createButton('pill', {
        content: 'Action',
        'data-testid': 'save-btn',
        'aria-expanded': 'false',
        htmlAttributes: { 'data-testid': 'override-btn', 'data-extra': '1' },
        reference: false,
      });
      const el = ref.getElement();
      expect(el.getAttribute('data-testid')).toBe('override-btn');
      expect(el.getAttribute('aria-expanded')).toBe('false');
      expect(el.getAttribute('data-extra')).toBe('1');

      ref.hide();
      expect(el.hidden).toBe(true);
      expect(el.style.display).toBe('none');
      ref.show();
      expect(el.hidden).toBe(false);
      expect(el.style.display).not.toBe('none');
      ref.toggle();
      expect(el.hidden).toBe(true);
      ref.setVisible(true);
      expect(el.hidden).toBe(false);

      ref.setDisabled(true);
      expect(el.disabled).toBe(true);
      expect(el.getAttribute('aria-disabled')).toBe('true');

      ref.setInvalid(true, 'err-1');
      expect(el.getAttribute('aria-invalid')).toBe('true');
      expect(el.getAttribute('aria-errormessage')).toBe('err-1');

      ref.setAttributes({
        'data-state': 'ready',
        'aria-label': 'Updated Save',
        disabled: false,
        invalid: false,
      });
      expect(el.getAttribute('data-state')).toBe('ready');
      expect(el.getAttribute('aria-label')).toBe('Updated Save');
      expect(el.disabled).toBe(false);
      expect(el.hasAttribute('aria-invalid')).toBe(false);

      ref.destroy();
      ref.destroy();
    });

    it('normalizes Form events + actions + on* without double-firing and Input/Textarea lowercase key aliases', () => {
      const eventSubmit = vi.fn();
      const actionSubmit = vi.fn();
      const propSubmit = vi.fn();
      const eventInvalid = vi.fn();
      const eventInput = vi.fn();
      const eventChange = vi.fn();
      const eventReset = vi.fn();

      const formRef = UI.createForm('default', {
        onSubmit: propSubmit,
        actions: { submit: actionSubmit },
        events: {
          submit: eventSubmit,
          invalid: eventInvalid,
          input: eventInput,
          change: eventChange,
          reset: eventReset,
        },
        children: [
          { component: 'input', variant: 'rectangle', attributes: { name: 'email', required: true } },
        ],
        reference: false,
      });

      const formEl = formRef.getElement();
      const emailInput = formEl.querySelector('input[name="email"]');
      emailInput.value = 'a@b.com';

      formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      expect(propSubmit).toHaveBeenCalledTimes(1);
      expect(actionSubmit).toHaveBeenCalledTimes(1);
      expect(eventSubmit).toHaveBeenCalledTimes(1);
      expect(eventSubmit.mock.calls[0][1]).toEqual({ email: 'a@b.com' });

      emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      emailInput.dispatchEvent(new Event('change', { bubbles: true }));
      emailInput.dispatchEvent(new Event('invalid', { bubbles: false }));
      formEl.dispatchEvent(new Event('reset', { bubbles: true }));
      expect(eventInput).toHaveBeenCalledTimes(1);
      expect(eventChange).toHaveBeenCalledTimes(1);
      expect(eventInvalid).toHaveBeenCalledTimes(1);
      expect(eventReset).toHaveBeenCalledTimes(1);

      const kdLower = vi.fn();
      const kuLower = vi.fn();
      const kpLower = vi.fn();
      const kdCamel = vi.fn();
      const inputRef = UI.createInput('rectangle', {
        actions: {
          keyDown: kdCamel,
          keydown: kdLower,
          keyup: kuLower,
          keypress: kpLower,
        },
        reference: false,
      });
      const inEl = inputRef.getElement();
      inEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
      inEl.dispatchEvent(new KeyboardEvent('keyup', { key: 'a', bubbles: true }));
      inEl.dispatchEvent(new KeyboardEvent('keypress', { key: 'a', bubbles: true }));
      // keyDown takes precedence without double-firing keydown
      expect(kdCamel).toHaveBeenCalledTimes(1);
      expect(kdLower).toHaveBeenCalledTimes(0);
      expect(kuLower).toHaveBeenCalledTimes(1);
      expect(kpLower).toHaveBeenCalledTimes(1);

      const taKd = vi.fn();
      const taRef = UI.createTextarea('rectangle', {
        actions: { keydown: taKd },
        reference: false,
      });
      taRef.getElement().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(taKd).toHaveBeenCalledTimes(1);

      formRef.destroy();
      inputRef.destroy();
      taRef.destroy();
    });

    it('applies full typography properties in InteractiveBehaviour.applyTypographyStyles() and defines h1–h6/p/span rules in text.css', () => {
      const el = document.createElement('div');
      applyTypographyStyles(el, {}, {
        fontSize: 18,
        lineHeight: 1.4,
        textAlign: 'center',
        textTransform: 'uppercase',
        fontStyle: 'italic',
      });
      expect(el.style.fontSize).toBe('18px');
      expect(el.style.lineHeight).toBe('1.4');
      expect(el.style.textAlign).toBe('center');
      expect(el.style.textTransform).toBe('uppercase');
      expect(el.style.fontStyle).toBe('italic');

      const textCss = readFrameworkFile('Components/Text/text.css');
      for (const tag of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span']) {
        expect(textCss).toMatch(new RegExp(`${tag}\\.fw-text\\s*\\{`));
      }
    });

    it('supports Banner size ("fixed" default 175px, "compact", "auto") and rejects invalid size', () => {
      const fixedBanner = UI.createBanner('success', { content: 'Default fixed', reference: false });
      expect(fixedBanner.getElement().classList.contains('fw-banner--size-fixed')).toBe(true);

      const compactBanner = UI.createBanner('pause', {
        content: 'Compact',
        size: 'compact',
        reference: false,
      });
      expect(compactBanner.getElement().classList.contains('fw-banner--size-compact')).toBe(true);

      const autoBanner = UI.createBanner('failure', {
        content: 'Auto sizing banner content',
        size: 'auto',
        reference: false,
      });
      expect(autoBanner.getElement().classList.contains('fw-banner--size-auto')).toBe(true);

      autoBanner.setSize('compact');
      expect(autoBanner.getElement().classList.contains('fw-banner--size-compact')).toBe(true);

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(UI.createBanner('success', { content: 'Bad', size: 'giant' })).toBeNull();
      expect(errSpy).toHaveBeenCalled();

      const bannerCss = readFrameworkFile('Components/Banner/banner.css');
      expect(bannerCss).toMatch(/--fw-banner-height:\s*175px/);
      expect(bannerCss).toMatch(/\.fw-banner--size-compact/);
      expect(bannerCss).toMatch(/\.fw-banner--size-auto/);

      fixedBanner.destroy();
      compactBanner.destroy();
      autoBanner.destroy();
    });

    it('supports Table 2D arrays + columns object-array projection, setData/setColumns, XSS-safe cells, and overflow CSS', () => {
      const xssText = '<img src=x onerror=alert(1)>';
      const tbl = UI.createTable('rectangle', {
        columns: [
          { key: 'user.name', header: 'Name' },
          { key: 'role', header: 'Role', fallback: 'Member' },
        ],
        data: [
          { user: { name: xssText }, role: 'Admin' },
          { user: { name: 'Bob' } },
        ],
      });

      expect(tbl.getRowCount()).toBe(2);
      expect(tbl.getColumnCount()).toBe(2);
      expect(tbl.getCell(0, 0).textContent).toBe(xssText);
      expect(tbl.getCell(0, 0).querySelector('img')).toBeNull();
      expect(tbl.getCell(1, 1).textContent).toBe('Member');

      // Re-project existing object records with setColumns
      tbl.setColumns([{ key: 'role', header: 'Access', fallback: 'Guest' }]);
      expect(tbl.getColumnCount()).toBe(1);
      expect(tbl.getCell(0, 0).textContent).toBe('Admin');
      expect(tbl.getCell(1, 0).textContent).toBe('Guest');

      // setData accepts both object arrays and legacy 2D arrays
      tbl.setData([{ role: 'Owner' }]);
      expect(tbl.getCell(0, 0).textContent).toBe('Owner');

      tbl.setData([['LegacyCell']]);
      expect(tbl.getCell(0, 0).textContent).toBe('LegacyCell');

      const tableCss = readFrameworkFile('Components/Table/table.css');
      expect(tableCss).toMatch(/\.fw-table\s*\{[^}]*min-width:\s*0;/s);
      expect(tableCss).toMatch(/\.fw-table__content\s*\{[^}]*overflow-x:\s*auto;/s);

      tbl.destroy();
    });

    it('applies box-sizing: border-box across component stylesheets inside @layer framework', () => {
      const requiredCssChecks = [
        ['Components/Shapes/shape.css', /\.fw-shape--svg\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Shapes/shape.css', /\.fw-shape--css\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Text/text.css', /\.fw-text\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/FormControls/form-controls.css', /\.fw-form\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Layout/layout.css', /\.fw-layout\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Layout/grid.css', /\.fw-grid\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Layout/stack.css', /\.fw-stack\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Layout/dynamic.css', /\.fw-dynamic\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Status/loader.css', /\.fw-loader\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Card/card.css', /\.fw-card\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Overlay/overlay.css', /\.fw-dialog\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Input/input.css', /\.fw-input\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Button/button.css', /\.fw-btn\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Table/table.css', /\.fw-table\s*\{[^}]*box-sizing:\s*border-box;/s],
        ['Components/Banner/banner.css', /\.fw-banner\s*\{[^}]*box-sizing:\s*border-box;/s],
      ];

      for (const [file, pattern] of requiredCssChecks) {
        const cssText = readFrameworkFile(file);
        expect(cssText, `${file} missing expected box-sizing: border-box rule`).toMatch(pattern);
      }
    });
  });

  // =========================================================================
  // 9. Gate 2 Regression Fixes
  // =========================================================================
  describe('9. Gate 2 Regression Fixes', () => {
    it.each([
      ['Input', (shape) => UI.createInput(shape, { placeholder: 'P', dimensions: { width: 200, height: 44 }, reference: false })],
      ['Textarea', (shape) => UI.createTextarea(shape, { placeholder: 'T', dimensions: { width: 200, height: 80 }, reference: false })],
      ['Select', (shape) => UI.createSelect(shape, { options: ['A'], dimensions: { width: 200, height: 44 }, reference: false })],
      ['Checkbox', (shape) => UI.createCheckbox(shape, { label: 'C', dimensions: { width: 160, height: 44 }, reference: false })],
      ['Radio', (shape) => UI.createRadio(shape, { label: 'R', dimensions: { width: 160, height: 44 }, reference: false })],
      ['Dialog', (shape) => UI.createDialog(shape, { content: 'D', dimensions: { width: 240, height: 120 }, reference: false })],
    ])(
      'updates %s surface synchronously on data-theme changes without waiting for MutationObserver (CSS & SVG modes)',
      (_name, factory) => {
        // CSS mode (rectangle)
        const cssRef = factory('rectangle');
        const cssEl = cssRef.getElement();
        expect(cssEl.style.background).toContain('rgb(255, 255, 255)');

        document.documentElement.setAttribute('data-theme', 'dark');
        cssRef.setAttributes({ 'data-probe': 'sync-dark' });
        expect(cssEl.style.background).toContain('rgb(30, 41, 59)');

        document.documentElement.setAttribute('data-theme', 'light');
        cssRef.setInvalid(false);
        expect(cssEl.style.background).toContain('rgb(255, 255, 255)');
        cssRef.destroy();

        // SVG mode (hexagon)
        const svgRef = factory('hexagon');
        const svgEl = svgRef.getElement();
        const getFill = () => svgEl.querySelector('.fw-shape__fill')?.getAttribute('fill');
        expect(getFill()).toBe('#ffffff');

        document.documentElement.setAttribute('data-theme', 'dark');
        svgRef.setAttributes({ 'data-probe': 'sync-dark' });
        expect(getFill()).toBe('#1e293b');

        document.documentElement.setAttribute('data-theme', 'light');
        svgRef.setDisabled(false);
        expect(getFill()).toBe('#ffffff');
        svgRef.destroy();
      }
    );

    it('honors html.dark class and overrides prefers-color-scheme: dark when data-theme="light"', () => {
      document.documentElement.classList.add('dark');
      const darkRef = UI.createInput('rectangle', {
        dimensions: { width: 200, height: 44 },
        reference: false,
      });
      expect(darkRef.getElement().style.background).toContain('rgb(30, 41, 59)');
      darkRef.destroy();
      document.documentElement.classList.remove('dark');

      const origMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn((query) => ({
        matches: String(query).includes('prefers-color-scheme: dark'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      try {
        document.documentElement.setAttribute('data-theme', 'light');
        const lightOverrideRef = UI.createInput('rectangle', {
          dimensions: { width: 200, height: 44 },
          reference: false,
        });
        expect(lightOverrideRef.getElement().style.background).toContain('rgb(255, 255, 255)');
        lightOverrideRef.destroy();
      } finally {
        window.matchMedia = origMatchMedia;
      }
    });

    it('preserves full subclass reference across chained BaseComponent methods', () => {
      const gridRef = UI.createGrid({ columns: 2, identifiers: { id: 'reg-grid' } });
      expect(gridRef.show().append('A')).toBe(gridRef);
      expect(gridRef.count()).toBe(1);

      const stackRef = UI.createStack({ identifiers: { id: 'reg-stack' } });
      expect(stackRef.show().append('Layer')).toBe(stackRef);
      expect(stackRef.count()).toBe(1);

      const dynamicRef = UI.createDynamic({
        identifiers: { id: 'reg-dynamic' },
        views: {
          a: { component: 'text', content: 'A' },
          b: { component: 'text', content: 'B' },
        },
      });
      expect(dynamicRef.show()).toBe(dynamicRef);
      expect(dynamicRef.show().switchView('b')).toBe(true);
      expect(dynamicRef.getCurrentView()).toBe('b');

      const loaderRef = UI.createLoader('spinner', {
        identifiers: { id: 'reg-loader' },
        reference: false,
      });
      expect(loaderRef.show().setLabel('Almost done')).toBe(loaderRef);
      expect(loaderRef.getElement().textContent).toContain('Almost done');

      const rowRef = UI.createRow({ identifiers: { id: 'reg-row' } });
      expect(rowRef.show().setDirection('column')).toBe(rowRef);
      expect(rowRef.getElement().classList.contains('fw-column')).toBe(true);

      const cardRef = UI.createCard('rectangle', {
        identifiers: { id: 'reg-card' },
        content: 'Card',
        reference: false,
      });
      expect(cardRef.setInvalid(true)).toBe(cardRef);
      cardRef.setInvalid(true).setFill('#0f172a');
      expect(cardRef.getElement().getAttribute('aria-invalid')).toBe('true');
      expect(cardRef.getElement().style.background).toContain('rgb(15, 23, 42)');

      const buttonRef = UI.createButton('pill', {
        identifiers: { id: 'reg-btn' },
        content: 'Btn',
        reference: false,
      });
      try {
        expect(buttonRef.show()).toBe(buttonRef);
        expect(buttonRef.show().setDisabled(true)).toBe(buttonRef);
        expect(buttonRef.getElement().disabled).toBe(true);
      } finally {
        gridRef.destroy();
        stackRef.destroy();
        dynamicRef.destroy();
        loaderRef.destroy();
        rowRef.destroy();
        cardRef.destroy();
        buttonRef.destroy();
      }
    });

    it('preserves Identifiers.get(id) === ref identity for components created with identifiers', () => {
      const gridRef = UI.createGrid({ columns: 2, identifiers: { id: 'id-grid' } });
      const stackRef = UI.createStack({ identifiers: { id: 'id-stack' } });
      const dynamicRef = UI.createDynamic({
        identifiers: { id: 'id-dynamic' },
        views: { a: { component: 'text', content: 'A' } },
      });
      const loaderRef = UI.createLoader('spinner', {
        identifiers: { id: 'id-loader' },
        reference: false,
      });
      const rowRef = UI.createRow({ identifiers: { id: 'id-row' } });
      const cardRef = UI.createCard('rectangle', {
        identifiers: { id: 'id-card' },
        content: 'Card',
        reference: false,
      });
      const buttonRef = UI.createButton('pill', {
        identifiers: { id: 'id-btn' },
        content: 'Btn',
        reference: false,
      });

      try {
        expect(Identifiers.get('id-grid')).toBe(gridRef);
        expect(Identifiers.get('id-stack')).toBe(stackRef);
        expect(Identifiers.get('id-dynamic')).toBe(dynamicRef);
        expect(Identifiers.get('id-loader')).toBe(loaderRef);
        expect(Identifiers.get('id-row')).toBe(rowRef);
        expect(Identifiers.get('id-card')).toBe(cardRef);
        expect(Identifiers.get('id-btn')).toBe(buttonRef);
      } finally {
        gridRef.destroy();
        stackRef.destroy();
        dynamicRef.destroy();
        loaderRef.destroy();
        rowRef.destroy();
        cardRef.destroy();
        buttonRef.destroy();
      }
    });

    it('invokes bubbling events.change and events.input exactly once across Input, Textarea, Select, Checkbox, and Radio', () => {
      const inputChange = vi.fn();
      const inputInput = vi.fn();
      const inputRef = UI.createInput('rectangle', {
        events: { change: inputChange, input: inputInput },
        reference: false,
      });
      inputRef.getInputElement().dispatchEvent(new Event('input', { bubbles: true }));
      inputRef.getInputElement().dispatchEvent(new Event('change', { bubbles: true }));
      expect(inputInput).toHaveBeenCalledTimes(1);
      expect(inputChange).toHaveBeenCalledTimes(1);

      const taChange = vi.fn();
      const taInput = vi.fn();
      const taRef = UI.createTextarea('rectangle', {
        events: { change: taChange, input: taInput },
        reference: false,
      });
      taRef.getInputElement().dispatchEvent(new Event('input', { bubbles: true }));
      taRef.getInputElement().dispatchEvent(new Event('change', { bubbles: true }));
      expect(taInput).toHaveBeenCalledTimes(1);
      expect(taChange).toHaveBeenCalledTimes(1);

      const selChange = vi.fn();
      const selRef = UI.createSelect('rectangle', {
        options: ['One', 'Two'],
        events: { change: selChange },
        reference: false,
      });
      selRef.getSelectElement().dispatchEvent(new Event('change', { bubbles: true }));
      expect(selChange).toHaveBeenCalledTimes(1);

      const chkChange = vi.fn();
      const chkRef = UI.createCheckbox('rectangle', {
        label: 'Accept',
        events: { change: chkChange },
        reference: false,
      });
      chkRef.getElement().querySelector('input[type="checkbox"]').dispatchEvent(new Event('change', { bubbles: true }));
      expect(chkChange).toHaveBeenCalledTimes(1);

      const radChange = vi.fn();
      const radRef = UI.createRadio('rectangle', {
        options: ['A', 'B'],
        events: { change: radChange },
        reference: false,
      });
      radRef.getElement().querySelector('input[type="radio"]').dispatchEvent(new Event('change', { bubbles: true }));
      expect(radChange).toHaveBeenCalledTimes(1);

      inputRef.destroy();
      taRef.destroy();
      selRef.destroy();
      chkRef.destroy();
      radRef.destroy();
    });

    it('exposes states in Gateway schemas for Input/Textarea/Select/Checkbox/Radio/Table and re-renders 6-state overlays on Shaped form controls', () => {
      for (const compName of ['input', 'textarea', 'select', 'checkbox', 'radio', 'table']) {
        const entry = Gateway._components.get(compName);
        expect(entry?.schema?.states, `${compName} schema should declare states`).toEqual(['object']);
      }

      const states = {
        focus: { stroke: { colors: '#38bdf8', widths: 2 } },
        invalid: { stroke: { colors: '#ef4444', widths: 2 } },
        disabled: { fill: '#f1f5f9', stroke: { colors: '#cbd5e1', widths: 1 } },
      };

      const selRef = UI.createSelect('rectangle', {
        options: ['One'],
        dimensions: { width: 200, height: 44 },
        states,
        reference: false,
      });
      selRef.getSelectElement().dispatchEvent(new FocusEvent('focus'));
      expect(selRef.getElement().style.borderColor).toBe('rgb(56, 189, 248)');
      selRef.setInvalid(true);
      expect(selRef.getElement().style.borderColor).toBe('rgb(239, 68, 68)');
      selRef.setDisabled(true);
      expect(selRef.getElement().style.background).toContain('rgb(241, 245, 249)');
      selRef.destroy();

      const chkRef = UI.createCheckbox('rectangle', {
        label: 'Check',
        dimensions: { width: 160, height: 44 },
        states,
        reference: false,
      });
      const chkInput = chkRef.getElement().querySelector('input[type="checkbox"]');
      chkInput.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(chkRef.getElement().style.borderColor).toBe('rgb(56, 189, 248)');
      chkRef.setInvalid(true);
      expect(chkRef.getElement().style.borderColor).toBe('rgb(239, 68, 68)');
      chkRef.setDisabled(true);
      expect(chkRef.getElement().style.background).toContain('rgb(241, 245, 249)');
      chkRef.destroy();

      const radRef = UI.createRadio('rectangle', {
        label: 'Radio',
        dimensions: { width: 160, height: 44 },
        states,
        reference: false,
      });
      const radInput = radRef.getElement().querySelector('input[type="radio"]');
      radInput.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(radRef.getElement().style.borderColor).toBe('rgb(56, 189, 248)');
      radRef.setInvalid(true);
      expect(radRef.getElement().style.borderColor).toBe('rgb(239, 68, 68)');
      radRef.setDisabled(true);
      expect(radRef.getElement().style.background).toContain('rgb(241, 245, 249)');
      radRef.destroy();

      const taRef = UI.createTextarea('rectangle', {
        placeholder: 'Bio',
        dimensions: { width: 200, height: 80 },
        states,
        reference: false,
      });
      taRef.getInputElement().dispatchEvent(new FocusEvent('focus'));
      expect(taRef.getElement().style.borderColor).toBe('rgb(56, 189, 248)');
      taRef.setInvalid(true);
      expect(taRef.getElement().style.borderColor).toBe('rgb(239, 68, 68)');
      taRef.setDisabled(true);
      expect(taRef.getElement().style.background).toContain('rgb(241, 245, 249)');
      taRef.destroy();
    });

    it('preserves exact ComponentReference identity (=== ref) on setAttributes/setDisabled/setInvalid/hide/show/setVisible across all 32 widgets and shaped variants', () => {
      const cases = [...ALL_32_WIDGETS, ...SHAPED_WIDGET_VARIANTS];
      for (const [name, variant, attrs] of cases) {
        const label = `${name}(${variant})`;
        const ref = UI[`create${name}`](variant, { ...attrs, reference: false });
        try {
          expect(ref, `${label} ref`).not.toBeNull();
          expect(ref.setAttributes({}), `${label}.setAttributes({})`).toBe(ref);
          expect(ref.setDisabled(true), `${label}.setDisabled(true)`).toBe(ref);
          expect(ref.setInvalid(true), `${label}.setInvalid(true)`).toBe(ref);
          expect(ref.hide(), `${label}.hide()`).toBe(ref);
          expect(ref.show(), `${label}.show()`).toBe(ref);
          expect(ref.setVisible(true), `${label}.setVisible(true)`).toBe(ref);
        } finally {
          ref?.destroy?.();
        }
      }
    });
  });
});
