// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { UI, Identifiers, ShapeRegistry, StrokeRegistry } from '../UI.js';
import { Gateway } from '../Components/Core/Gateway.js';

import { BUTTON_DEFINITION } from '../Components/Button/ButtonGateway.js';
import { TEXT_DEFINITION } from '../Components/Text/TextGateway.js';
import { CARD_DEFINITION } from '../Components/Card/CardGateway.js';
import { BANNER_DEFINITION } from '../Components/Banner/BannerGateway.js';
import { TABLE_DEFINITION } from '../Components/Table/TableGateway.js';
import { INPUT_DEFINITION } from '../Components/Input/InputGateway.js';
import { ROW_DEFINITION } from '../Components/Layout/RowGateway.js';
import { COLUMN_DEFINITION } from '../Components/Layout/ColumnGateway.js';
import { GRID_DEFINITION } from '../Components/Layout/GridGateway.js';
import { STACK_DEFINITION } from '../Components/Layout/StackGateway.js';
import { DYNAMIC_DEFINITION } from '../Components/Layout/DynamicGateway.js';
import { TEXTAREA_DEFINITION } from '../Components/FormControls/TextareaGateway.js';
import { SELECT_DEFINITION } from '../Components/FormControls/SelectGateway.js';
import { CHECKBOX_DEFINITION } from '../Components/FormControls/CheckboxGateway.js';
import { RADIO_DEFINITION } from '../Components/FormControls/RadioGateway.js';
import { FORM_DEFINITION } from '../Components/FormControls/FormGateway.js';
import { LINK_DEFINITION } from '../Components/Link/LinkGateway.js';
import { IMAGE_DEFINITION } from '../Components/Image/ImageGateway.js';
import { LIST_DEFINITION } from '../Components/List/ListGateway.js';
import { DIALOG_DEFINITION } from '../Components/Overlay/DialogGateway.js';
import { ACCORDION_DEFINITION } from '../Components/Overlay/AccordionGateway.js';
import { VIDEO_DEFINITION } from '../Components/Media/VideoGateway.js';
import { AUDIO_DEFINITION } from '../Components/Media/AudioGateway.js';
import { CANVAS_DEFINITION } from '../Components/Media/CanvasGateway.js';
import { PROGRESS_DEFINITION } from '../Components/Status/ProgressGateway.js';
import { METER_DEFINITION } from '../Components/Status/MeterGateway.js';
import { LOADER_DEFINITION } from '../Components/Status/LoaderGateway.js';
import { NAV_DEFINITION } from '../Components/Landmarks/NavGateway.js';
import { HEADER_DEFINITION } from '../Components/Landmarks/HeaderGateway.js';
import { MAIN_DEFINITION } from '../Components/Landmarks/MainGateway.js';
import { SECTION_DEFINITION } from '../Components/Landmarks/SectionGateway.js';
import { FOOTER_DEFINITION } from '../Components/Landmarks/FooterGateway.js';

const WIDGET_SPECS = [
  { name: 'Row', variant: 'default', attrs: { gap: 8 }, defaultReturnReference: true, hasDefaultVariant: true, def: ROW_DEFINITION },
  { name: 'Column', variant: 'default', attrs: { gap: 8 }, defaultReturnReference: true, hasDefaultVariant: true, def: COLUMN_DEFINITION },
  { name: 'Grid', variant: 'default', attrs: { columns: 2 }, defaultReturnReference: true, hasDefaultVariant: true, def: GRID_DEFINITION },
  { name: 'Stack', variant: 'default', attrs: {}, defaultReturnReference: true, hasDefaultVariant: true, def: STACK_DEFINITION },
  { name: 'Dynamic', variant: 'default', attrs: { views: { a: { component: 'text', content: 'A' }, b: { component: 'text', content: 'B' } } }, defaultReturnReference: true, hasDefaultVariant: true, def: DYNAMIC_DEFINITION },
  { name: 'Card', variant: 'rectangle', attrs: { content: 'Card' }, defaultReturnReference: false, hasDefaultVariant: true, def: CARD_DEFINITION },
  { name: 'Nav', variant: 'default', attrs: { content: 'Nav' }, defaultReturnReference: false, hasDefaultVariant: true, def: NAV_DEFINITION },
  { name: 'Header', variant: 'default', attrs: { content: 'Header' }, defaultReturnReference: false, hasDefaultVariant: true, def: HEADER_DEFINITION },
  { name: 'Main', variant: 'default', attrs: { content: 'Main' }, defaultReturnReference: false, hasDefaultVariant: true, def: MAIN_DEFINITION },
  { name: 'Section', variant: 'default', attrs: { content: 'Section' }, defaultReturnReference: false, hasDefaultVariant: true, def: SECTION_DEFINITION },
  { name: 'Footer', variant: 'default', attrs: { content: 'Footer' }, defaultReturnReference: false, hasDefaultVariant: true, def: FOOTER_DEFINITION },
  { name: 'Form', variant: 'default', attrs: {}, defaultReturnReference: false, hasDefaultVariant: true, def: FORM_DEFINITION },
  { name: 'Input', variant: 'rectangle', attrs: { placeholder: 'Enter text' }, defaultReturnReference: false, hasDefaultVariant: true, def: INPUT_DEFINITION },
  { name: 'Textarea', variant: 'rectangle', attrs: { placeholder: 'Enter bio' }, defaultReturnReference: false, hasDefaultVariant: true, def: TEXTAREA_DEFINITION },
  { name: 'Select', variant: 'rectangle', attrs: { options: ['One', 'Two'] }, defaultReturnReference: false, hasDefaultVariant: true, def: SELECT_DEFINITION },
  { name: 'Checkbox', variant: 'rectangle', attrs: { label: 'Check me' }, defaultReturnReference: false, hasDefaultVariant: true, def: CHECKBOX_DEFINITION },
  { name: 'Radio', variant: 'rectangle', attrs: { options: ['A', 'B'] }, defaultReturnReference: false, hasDefaultVariant: true, def: RADIO_DEFINITION },
  { name: 'Button', variant: 'rectangle', attrs: { content: 'Click' }, defaultReturnReference: false, hasDefaultVariant: false, def: BUTTON_DEFINITION },
  { name: 'Text', variant: 'default', attrs: { content: 'Hello' }, defaultReturnReference: false, hasDefaultVariant: true, def: TEXT_DEFINITION },
  { name: 'Link', variant: 'default', attrs: { href: '#top', content: 'Go' }, defaultReturnReference: true, hasDefaultVariant: true, def: LINK_DEFINITION },
  { name: 'Image', variant: 'default', attrs: { src: 'safe.png', alt: 'Safe' }, defaultReturnReference: true, hasDefaultVariant: true, def: IMAGE_DEFINITION },
  { name: 'List', variant: 'default', attrs: { items: ['Item 1'] }, defaultReturnReference: true, hasDefaultVariant: true, def: LIST_DEFINITION },
  { name: 'Banner', variant: 'success', attrs: { content: 'Saved', animation: 'none' }, defaultReturnReference: false, hasDefaultVariant: true, def: BANNER_DEFINITION },
  { name: 'Table', variant: 'rectangle', attrs: { headers: ['Col'], data: [['Val']] }, defaultReturnReference: true, hasDefaultVariant: true, def: TABLE_DEFINITION },
  { name: 'Dialog', variant: 'default', attrs: { content: 'Dialog body' }, defaultReturnReference: false, hasDefaultVariant: true, def: DIALOG_DEFINITION },
  { name: 'Accordion', variant: 'default', attrs: { summary: 'Details', content: 'Body' }, defaultReturnReference: false, hasDefaultVariant: true, def: ACCORDION_DEFINITION },
  { name: 'Progress', variant: 'default', attrs: { value: 40, max: 100 }, defaultReturnReference: false, hasDefaultVariant: true, def: PROGRESS_DEFINITION },
  { name: 'Meter', variant: 'default', attrs: { value: 50, min: 0, max: 100 }, defaultReturnReference: false, hasDefaultVariant: true, def: METER_DEFINITION },
  { name: 'Loader', variant: 'spinner', attrs: { label: 'Loading' }, defaultReturnReference: false, hasDefaultVariant: true, def: LOADER_DEFINITION },
  { name: 'Video', variant: 'default', attrs: { src: 'clip.mp4' }, defaultReturnReference: false, hasDefaultVariant: true, def: VIDEO_DEFINITION },
  { name: 'Audio', variant: 'default', attrs: { src: 'track.mp3' }, defaultReturnReference: false, hasDefaultVariant: true, def: AUDIO_DEFINITION },
  { name: 'Canvas', variant: 'default', attrs: { width: 120, height: 60 }, defaultReturnReference: false, hasDefaultVariant: true, def: CANVAS_DEFINITION },
];

const XSS_PAYLOADS = [
  '<img src=x onerror=alert(1)>',
  '<script>window.__xss=1</script>',
  '" onmouseover="alert(1)',
];

const NEUTRAL_SURFACE_WIDGETS = new Set([
  'Input',
  'Textarea',
  'Select',
  'Checkbox',
  'Radio',
  'Table',
  'Card',
  'Dialog',
]);

function isComponentReference(val) {
  return Boolean(val && typeof val === 'object' && !(val instanceof HTMLElement) && typeof val.getElement === 'function');
}

function createLeakTracker() {
  const activeListeners = new Set();
  const activeTimeouts = new Set();
  const activeIntervals = new Set();
  const activeRafs = new Set();
  const activeObservers = new Set();

  const origAdd = EventTarget.prototype.addEventListener;
  const origRemove = EventTarget.prototype.removeEventListener;
  const listenerKeyMap = new Map();

  const getKey = (target, type, listener, options) => {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    return { target, type, listener, capture };
  };

  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (typeof listener === 'function' || (listener && typeof listener.handleEvent === 'function')) {
      const entry = getKey(this, type, listener, options);
      const isOnce = Boolean(options && typeof options === 'object' && options.once);
      entry.once = isOnce;
      let list = listenerKeyMap.get(this);
      if (!list) {
        list = [];
        listenerKeyMap.set(this, list);
      }
      const exists = list.some(
        (e) => e.type === entry.type && e.listener === entry.listener && e.capture === entry.capture
      );
      if (!exists) {
        list.push(entry);
        activeListeners.add(entry);
      }
    }
    return origAdd.call(this, type, listener, options);
  };

  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const list = listenerKeyMap.get(this);
    if (list) {
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        if (e.type === type && e.listener === listener && e.capture === capture) {
          activeListeners.delete(e);
          list.splice(i, 1);
        }
      }
    }
    return origRemove.call(this, type, listener, options);
  };

  const origSetTimeout = globalThis.setTimeout;
  const origClearTimeout = globalThis.clearTimeout;
  globalThis.setTimeout = function (fn, delay, ...args) {
    let id;
    const wrapped = (...cbArgs) => {
      activeTimeouts.delete(id);
      if (typeof fn === 'function') return fn(...cbArgs);
    };
    id = origSetTimeout.call(globalThis, wrapped, delay, ...args);
    activeTimeouts.add(id);
    return id;
  };
  globalThis.clearTimeout = function (id) {
    activeTimeouts.delete(id);
    return origClearTimeout.call(globalThis, id);
  };

  const origSetInterval = globalThis.setInterval;
  const origClearInterval = globalThis.clearInterval;
  globalThis.setInterval = function (fn, delay, ...args) {
    const id = origSetInterval.call(globalThis, fn, delay, ...args);
    activeIntervals.add(id);
    return id;
  };
  globalThis.clearInterval = function (id) {
    activeIntervals.delete(id);
    return origClearInterval.call(globalThis, id);
  };

  const origRaf = globalThis.requestAnimationFrame;
  const origCaf = globalThis.cancelAnimationFrame;
  if (typeof origRaf === 'function') {
    globalThis.requestAnimationFrame = function (cb) {
      let id;
      id = origRaf.call(globalThis, (ts) => {
        activeRafs.delete(id);
        return cb(ts);
      });
      activeRafs.add(id);
      return id;
    };
  }
  if (typeof origCaf === 'function') {
    globalThis.cancelAnimationFrame = function (id) {
      activeRafs.delete(id);
      return origCaf.call(globalThis, id);
    };
  }

  const OrigRO = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class TrackedResizeObserver {
    constructor(cb) {
      this._cb = cb;
      this._observed = new Set();
    }
    observe(target) {
      this._observed.add(target);
      activeObservers.add(this);
    }
    unobserve(target) {
      this._observed.delete(target);
      if (this._observed.size === 0) activeObservers.delete(this);
    }
    disconnect() {
      this._observed.clear();
      activeObservers.delete(this);
    }
  };

  return {
    getActiveListeners: () => Array.from(activeListeners).filter((e) => !e.once),
    getActiveTimeouts: () => Array.from(activeTimeouts),
    getActiveIntervals: () => Array.from(activeIntervals),
    getActiveRafs: () => Array.from(activeRafs),
    getActiveObservers: () => Array.from(activeObservers),
    restore() {
      EventTarget.prototype.addEventListener = origAdd;
      EventTarget.prototype.removeEventListener = origRemove;
      globalThis.setTimeout = origSetTimeout;
      globalThis.clearTimeout = origClearTimeout;
      globalThis.setInterval = origSetInterval;
      globalThis.clearInterval = origClearInterval;
      if (origRaf) globalThis.requestAnimationFrame = origRaf;
      if (origCaf) globalThis.cancelAnimationFrame = origCaf;
      globalThis.ResizeObserver = OrigRO;
    },
  };
}

describe('QA Core Contracts, Lifecycle & Registry Matrix (32 Widgets)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.className = '';
    Identifiers._registry.clear();
    delete window.__xss;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    Identifiers._registry.clear();
    delete window.__xss;
  });

  // =========================================================================
  // 1. Creation & Mounting Permutations (32 widgets × modes)
  // =========================================================================
  describe('1. Creation & Mounting Permutations (all 32 widgets)', () => {
    expect(WIDGET_SPECS).toHaveLength(32);

    it.each(WIDGET_SPECS)(
      '$name: default args, autoAppend: false, target/mountTarget (Element, valid & invalid CSS selectors), reference true/false, and 3rd-arg options override',
      ({ name, variant, attrs, defaultReturnReference, hasDefaultVariant }) => {
        const createFn = UI[`create${name}`];
        expect(typeof createFn).toBe('function');

        // 1a. Default args (0-arg for widgets with non-empty defaultVariant; explicit default variant for Button)
        if (hasDefaultVariant) {
          const defRes = createFn();
          expect(defRes, `${name} 0-arg`).not.toBeNull();
          if (defaultReturnReference) {
            expect(isComponentReference(defRes), `${name} defaultReturnReference=true`).toBe(true);
            expect(document.body.contains(defRes.getElement())).toBe(true);
            defRes.destroy();
          } else {
            expect(defRes).toBeInstanceOf(HTMLElement);
            expect(document.body.contains(defRes)).toBe(true);
          }
        } else {
          const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
          expect(createFn()).toBeNull();
          expect(errSpy).toHaveBeenCalled();
          errSpy.mockRestore();
          const btnDefault = createFn(variant, attrs);
          expect(btnDefault).toBeInstanceOf(HTMLElement);
          expect(document.body.contains(btnDefault)).toBe(true);
        }
        document.body.innerHTML = '';

        // 1b. autoAppend: false (via attrs and via 3rd-arg options)
        const noAppendAttr = createFn(variant, { ...attrs, autoAppend: false, reference: false });
        expect(noAppendAttr).not.toBeNull();
        expect(document.body.contains(noAppendAttr.getElement())).toBe(false);
        noAppendAttr.destroy();

        const noAppendOpt = createFn(variant, { ...attrs, reference: false }, { autoAppend: false });
        expect(noAppendOpt).not.toBeNull();
        expect(document.body.contains(noAppendOpt.getElement())).toBe(false);
        noAppendOpt.destroy();

        // 1c. Custom target / mountTarget via DOM Element
        const hostEl = document.createElement('div');
        hostEl.id = `qa-host-${name.toLowerCase()}`;
        document.body.appendChild(hostEl);

        const viaOptTarget = createFn(variant, { ...attrs, reference: false }, { target: hostEl });
        expect(viaOptTarget).not.toBeNull();
        expect(hostEl.contains(viaOptTarget.getElement())).toBe(true);
        expect(viaOptTarget.getElement().parentElement).toBe(hostEl);
        viaOptTarget.destroy();

        const viaAttrMount = createFn(variant, { ...attrs, mountTarget: hostEl, reference: false });
        expect(viaAttrMount).not.toBeNull();
        expect(hostEl.contains(viaAttrMount.getElement())).toBe(true);
        viaAttrMount.destroy();

        // 1d. Custom target / mountTarget via valid CSS selector string
        const viaSelOpt = createFn(
          variant,
          { ...attrs, reference: false },
          { target: `#qa-host-${name.toLowerCase()}` }
        );
        expect(viaSelOpt).not.toBeNull();
        expect(hostEl.contains(viaSelOpt.getElement())).toBe(true);
        viaSelOpt.destroy();

        const viaSelMount = createFn(
          variant,
          { ...attrs, mountTarget: `#qa-host-${name.toLowerCase()}`, reference: false }
        );
        expect(viaSelMount).not.toBeNull();
        expect(hostEl.contains(viaSelMount.getElement())).toBe(true);
        viaSelMount.destroy();

        // 1e. Invalid / non-existent & malformed CSS selector cleanup (must not throw or leak)
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const beforeCount = document.body.children.length;
        const badNonExist = createFn(
          variant,
          { ...attrs, identifiers: { id: `bad-nonexist-${name}` }, reference: false },
          { target: '#definitely-does-not-exist' }
        );
        expect(badNonExist).toBeNull();
        expect(errSpy).toHaveBeenCalled();
        expect(Identifiers.get(`bad-nonexist-${name}`)).toBeNull();
        expect(document.body.children.length).toBe(beforeCount);

        errSpy.mockClear();
        const badSyntax = createFn(
          variant,
          { ...attrs, identifiers: { id: `bad-syntax-${name}` }, reference: false },
          { mountTarget: '###invalid[selector' }
        );
        expect(badSyntax).toBeNull();
        expect(errSpy).toHaveBeenCalled();
        expect(Identifiers.get(`bad-syntax-${name}`)).toBeNull();
        expect(document.body.children.length).toBe(beforeCount);

        // Also test attrs.target non-existent / malformed adoption selector (except Link where target is HTML <a target>)
        if (name !== 'Link') {
          errSpy.mockClear();
          const badAdopt = createFn(variant, {
            ...attrs,
            identifiers: { id: `bad-adopt-${name}` },
            target: '#nonexistent-adopt',
          });
          expect(badAdopt).toBeNull();
          expect(errSpy).toHaveBeenCalled();
          expect(Identifiers.get(`bad-adopt-${name}`)).toBeNull();

          errSpy.mockClear();
          const badAdoptSyntax = createFn(variant, {
            ...attrs,
            identifiers: { id: `bad-adopt-syn-${name}` },
            target: '###bad[sel',
          });
          expect(badAdoptSyntax).toBeNull();
          expect(errSpy).toHaveBeenCalled();
          expect(Identifiers.get(`bad-adopt-syn-${name}`)).toBeNull();
        }
        errSpy.mockRestore();

        // 1f. reference: false (ComponentReference) vs reference: true (raw DOM element)
        const refFalse = createFn(variant, { ...attrs, reference: false });
        expect(isComponentReference(refFalse)).toBe(true);
        expect(refFalse.getElement()).toBeInstanceOf(HTMLElement);
        refFalse.destroy();

        const refTrue = createFn(variant, { ...attrs, reference: true });
        expect(refTrue).toBeInstanceOf(HTMLElement);
        expect(typeof refTrue.getElement).toBe('undefined');

        // 1g. Third-arg options override (overrides attrs reference & autoAppend & target)
        const optOverrideRef = createFn(
          variant,
          { ...attrs, reference: true, autoAppend: true },
          { reference: false, autoAppend: false }
        );
        expect(isComponentReference(optOverrideRef)).toBe(true);
        expect(document.body.contains(optOverrideRef.getElement())).toBe(false);
        optOverrideRef.destroy();

        const optOverrideDom = createFn(
          variant,
          { ...attrs, reference: false, autoAppend: false },
          { reference: true, autoAppend: true, target: hostEl }
        );
        expect(optOverrideDom).toBeInstanceOf(HTMLElement);
        expect(hostEl.contains(optOverrideDom)).toBe(true);
      }
    );
  });

  // =========================================================================
  // 2. Chainable ComponentReference API (all 32 widgets)
  // =========================================================================
  describe('2. Chainable ComponentReference API & DOM Effects (all 32 widgets)', () => {
    it.each(WIDGET_SPECS)(
      '$name: exposes and returns === ref for show/hide/toggle/setVisible/setDisabled/setInvalid/setAttributes with real DOM effects',
      ({ name, variant, attrs }) => {
        const ref = UI[`create${name}`](variant, { ...attrs, reference: false });
        expect(isComponentReference(ref)).toBe(true);
        const el = ref.getElement();

        try {
          // hide() / show() / setVisible()
          expect(ref.hide()).toBe(ref);
          expect(el.hidden).toBe(true);
          expect(el.style.display).toBe('none');

          expect(ref.show()).toBe(ref);
          expect(el.hidden).toBe(false);
          expect(el.style.display).not.toBe('none');

          expect(ref.setVisible(false)).toBe(ref);
          expect(el.hidden).toBe(true);

          expect(ref.setVisible(true)).toBe(ref);
          expect(el.hidden).toBe(false);

          // toggle()
          if (name === 'Dialog' || name === 'Accordion') {
            expect(ref.isOpen()).toBe(false);
            expect(ref.toggle()).toBe(ref);
            expect(ref.isOpen()).toBe(true);
            expect(ref.toggle()).toBe(ref);
            expect(ref.isOpen()).toBe(false);
          } else {
            expect(ref.toggle()).toBe(ref);
            expect(el.hidden).toBe(true);
            expect(ref.toggle()).toBe(ref);
            expect(el.hidden).toBe(false);
          }

          // setDisabled(true / false)
          expect(ref.setDisabled(true)).toBe(ref);
          if (name === 'Button') {
            expect(el.disabled).toBe(true);
          } else if (name === 'Input' || name === 'Textarea') {
            expect(ref.getInputElement().disabled).toBe(true);
            expect(el.getAttribute('aria-disabled')).toBe('true');
          } else if (name === 'Select') {
            expect(ref.getSelectElement().disabled).toBe(true);
            expect(el.getAttribute('aria-disabled')).toBe('true');
          } else if (name === 'Checkbox' || name === 'Radio') {
            expect(ref.getInputElements().every((inp) => inp.disabled)).toBe(true);
            expect(el.getAttribute('aria-disabled')).toBe('true');
          } else if (name === 'Accordion') {
            expect(ref.getSummaryElement().getAttribute('aria-disabled')).toBe('true');
          } else {
            expect(el.getAttribute('aria-disabled')).toBe('true');
          }

          expect(ref.setDisabled(false)).toBe(ref);
          if (name === 'Button') {
            expect(el.disabled).toBe(false);
          } else if (name === 'Input' || name === 'Textarea') {
            expect(ref.getInputElement().disabled).toBe(false);
            expect(el.hasAttribute('aria-disabled')).toBe(false);
          } else if (name === 'Select') {
            expect(ref.getSelectElement().disabled).toBe(false);
            expect(el.hasAttribute('aria-disabled')).toBe(false);
          } else if (name === 'Checkbox' || name === 'Radio') {
            expect(ref.getInputElements().every((inp) => !inp.disabled)).toBe(true);
            expect(el.hasAttribute('aria-disabled')).toBe(false);
          } else if (name === 'Accordion') {
            expect(ref.getSummaryElement().hasAttribute('aria-disabled')).toBe(false);
          } else {
            expect(el.hasAttribute('aria-disabled')).toBe(false);
          }

          // setInvalid(true, errorId) / setInvalid(false)
          expect(ref.setInvalid(true, 'err-field-1')).toBe(ref);
          expect(el.getAttribute('aria-invalid')).toBe('true');
          expect(el.getAttribute('aria-errormessage')).toBe('err-field-1');
          expect(el.classList.contains('fw-invalid')).toBe(true);

          expect(ref.setInvalid(false)).toBe(ref);
          expect(el.hasAttribute('aria-invalid')).toBe(false);
          expect(el.hasAttribute('aria-errormessage')).toBe(false);
          expect(el.classList.contains('fw-invalid')).toBe(false);

          // setAttributes(partial)
          expect(
            ref.setAttributes({
              'data-qa-state': 'updated',
              'aria-label': `Updated ${name}`,
              htmlAttributes: { 'data-qa-precedence': 'from-html' },
            })
          ).toBe(ref);
          expect(el.getAttribute('data-qa-state')).toBe('updated');
          expect(el.getAttribute('aria-label')).toBe(`Updated ${name}`);
          expect(el.getAttribute('data-qa-precedence')).toBe('from-html');
        } finally {
          ref.destroy();
        }
      }
    );
  });

  // =========================================================================
  // 3. Attribute Passthrough & Precedence (all 32 widgets)
  // =========================================================================
  describe('3. data-* and aria-* Passthrough vs htmlAttributes Precedence (all 32 widgets)', () => {
    it.each(WIDGET_SPECS)(
      '$name: passes through data-*/aria-* and gives htmlAttributes precedence',
      ({ name, variant, attrs }) => {
        const ref = UI[`create${name}`](variant, {
          ...attrs,
          'data-pass': 'top-pass',
          'data-override': 'from-top',
          'aria-roledescription': 'widget-role',
          'aria-description': 'from-top-aria',
          htmlAttributes: {
            'data-override': 'from-html-attrs',
            'data-html-only': 'only-html',
            'aria-description': 'from-html-aria',
          },
          reference: false,
        });

        try {
          const el = ref.getElement();
          expect(el.getAttribute('data-pass')).toBe('top-pass');
          expect(el.getAttribute('aria-roledescription')).toBe('widget-role');
          expect(el.getAttribute('data-html-only')).toBe('only-html');
          expect(el.getAttribute('data-override')).toBe('from-html-attrs');
          expect(el.getAttribute('aria-description')).toBe('from-html-aria');
        } finally {
          ref.destroy();
        }
      }
    );
  });

  // =========================================================================
  // 4. Idempotent destroy() & Leak Test (all 32 widgets)
  // =========================================================================
  describe('4. Idempotent destroy() & Leak Test (all 32 widgets)', () => {
    it.each(WIDGET_SPECS)(
      '$name: mount + destroy() twice cleanly unregisters Identifiers and leaks zero listeners, timers, RAFs, ResizeObservers, or orphaned nodes',
      ({ name, variant, attrs }) => {
        const tracker = createLeakTracker();
        const container = document.createElement('div');
        document.body.appendChild(container);
        const idKey = `leak-id-${name.toLowerCase()}`;
        const nameKey = `leak-name-${name.toLowerCase()}`;

        try {
          const extraAttrs = { ...attrs };
          if (name === 'Dynamic') {
            extraAttrs.transition = { preset: 'fade', durationMs: 250 };
          }
          if (name === 'Text') {
            extraAttrs.fitToContainer = true;
          }

          const ref = UI[`create${name}`](
            variant,
            {
              ...extraAttrs,
              identifiers: { id: idKey, name: nameKey },
              events: { click: () => {} },
              reference: false,
            },
            { target: container }
          );

          expect(ref).not.toBeNull();
          expect(Identifiers.get(idKey)).toBe(ref);
          expect(Identifiers.get(nameKey)).toBe(ref);

          // Trigger widget-specific timers/animations before destroy where applicable
          if (name === 'Dynamic') {
            ref.switchView('b');
          }

          const el = ref.getElement();
          expect(() => {
            ref.destroy();
            ref.destroy();
          }).not.toThrow();

          // Identifiers must be unregistered
          expect(Identifiers.get(idKey)).toBeNull();
          expect(Identifiers.get(nameKey)).toBeNull();

          // Zero leaked listeners, timers, RAFs, ResizeObservers
          expect(tracker.getActiveListeners(), `${name} leaked listeners`).toEqual([]);
          expect(tracker.getActiveTimeouts(), `${name} leaked timeouts`).toEqual([]);
          expect(tracker.getActiveIntervals(), `${name} leaked intervals`).toEqual([]);
          expect(tracker.getActiveRafs(), `${name} leaked RAFs`).toEqual([]);
          expect(tracker.getActiveObservers(), `${name} leaked ResizeObservers`).toEqual([]);

          // Container / orphaned node check:
          // Banner self-removes; container widgets destroy owned child nodes; removing root leaves container clean.
          if (name === 'Banner') {
            expect(container.children.length).toBe(0);
          } else {
            if (['Row', 'Column', 'Grid', 'Stack', 'Dynamic'].includes(name)) {
              expect(el.children.length).toBe(0);
            }
            el.remove();
            expect(container.children.length).toBe(0);
          }
        } finally {
          tracker.restore();
        }
      }
    );

    it('TypewriterText and Banner.close() clean up interval/timeout timers on destroy()', () => {
      const tracker = createLeakTracker();
      try {
        const tw = UI.createText('typewriter', {
          content: 'Typing animation text',
          behaviour: { speed: 20, delay: 50, loop: true },
          reference: false,
        });
        expect(tracker.getActiveTimeouts().length).toBeGreaterThan(0);
        tw.destroy();
        tw.destroy();
        expect(tracker.getActiveTimeouts()).toEqual([]);
        expect(tracker.getActiveIntervals()).toEqual([]);

        const banner = UI.createBanner('success', {
          content: 'Closing banner',
          animation: 'pop',
          reference: false,
        });
        banner.close();
        banner.destroy();
        banner.destroy();
        expect(tracker.getActiveTimeouts()).toEqual([]);
        expect(tracker.getActiveRafs()).toEqual([]);
        expect(tracker.getActiveObservers()).toEqual([]);
      } finally {
        tracker.restore();
      }
    });

    it('preserves Identifiers.get(newId) === ref after setIdentifiers/setAttributes and cleans up leaked resources if validateAndRender throws', () => {
      const ref = UI.createText('default', {
        content: 'Identity check',
        identifiers: { id: 'initial-txt-id' },
        reference: false,
      });
      expect(Identifiers.get('initial-txt-id')).toBe(ref);

      ref.setIdentifiers({ id: 'renamed-txt-id', name: 'renamedTxt' });
      expect(Identifiers.get('initial-txt-id')).toBeNull();
      expect(Identifiers.get('renamed-txt-id')).toBe(ref);
      expect(Identifiers.get('renamedTxt')).toBe(ref);

      ref.setAttributes({ identifiers: { id: 'attrs-txt-id' } });
      expect(Identifiers.get('renamed-txt-id')).toBeNull();
      expect(Identifiers.get('attrs-txt-id')).toBe(ref);
      ref.destroy();
      expect(Identifiers.get('attrs-txt-id')).toBeNull();

      // Exception during validateAndRender must call destroy() and unregister Identifiers
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const throwingReg = new Map([
        [
          'boom',
          class BoomComponent {
            constructor(attrs) {
              this.element = document.createElement('div');
              this._identifiers = { id: 'boom-id', name: '' };
              Identifiers.apply(this.element, this._identifiers, this);
              this.destroyed = false;
            }
            validateAndRender() {
              throw new TypeError('Simulated render boom');
            }
            destroy() {
              this.destroyed = true;
              Identifiers.unregister(this._identifiers, this.element);
            }
            getElement() {
              return this.element;
            }
            getReference() {
              return this;
            }
          },
        ],
      ]);
      const res = Gateway.create(throwingReg, 'boom', {}, {}, 'Test.Boom');
      expect(res).toBeNull();
      expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('Simulated render boom'));
      expect(Identifiers.get('boom-id')).toBeNull();
    });
  });

  // =========================================================================
  // 5. XSS Safety Fuzzing (all 32 widgets)
  // =========================================================================
  describe('5. XSS Safety Fuzzing (all 32 widgets)', () => {
    function buildXssAttrs(name, baseAttrs, payload) {
      const out = { ...baseAttrs, ariaLabel: payload, reference: false };
      switch (name) {
        case 'Button':
          return { ...out, content: payload, badge: payload, icon: payload };
        case 'Text':
          return { ...out, content: payload };
        case 'Card':
          return {
            ...out,
            content: payload,
            badge: payload,
            slot: { top: payload, center: payload },
          };
        case 'Banner':
          return { ...out, content: payload };
        case 'Table':
          return {
            ...out,
            caption: payload,
            emptyText: payload,
            columns: [{ key: 'label', header: payload, fallback: payload }],
            data: [{ label: payload }, {}],
          };
        case 'Input':
        case 'Textarea':
          return {
            ...out,
            value: payload,
            placeholder: payload,
            label: payload,
            prefix: payload,
            suffix: payload,
          };
        case 'Select':
          return {
            ...out,
            label: payload,
            placeholder: payload,
            options: [payload, { label: payload, value: 'v1' }],
          };
        case 'Checkbox':
        case 'Radio':
          return {
            ...out,
            label: payload,
            options: [{ label: payload, value: 'opt1' }],
          };
        case 'Form':
          return {
            ...out,
            children: [{ component: 'text', attributes: { content: payload } }],
          };
        case 'Row':
        case 'Column':
        case 'Grid':
        case 'Stack':
          return { ...out, children: [payload] };
        case 'Dynamic':
          return { ...out, views: { a: payload } };
        case 'Link':
          return { ...out, href: '#safe', content: payload };
        case 'Image':
          return { ...out, src: 'safe.png', alt: payload };
        case 'List':
          return { ...out, items: [payload], emptyText: payload };
        case 'Dialog':
          return { ...out, content: payload };
        case 'Accordion':
          return { ...out, summary: payload, content: payload };
        case 'Loader':
          return { ...out, label: payload };
        case 'Nav':
        case 'Header':
        case 'Main':
        case 'Section':
        case 'Footer':
          return { ...out, content: payload };
        default:
          return out;
      }
    }

    it.each(WIDGET_SPECS)(
      '$name: escapes XSS payloads safely across text/label/placeholder/header/cell/ariaLabel/option/item props',
      ({ name, variant, attrs }) => {
        for (const payload of XSS_PAYLOADS) {
          const xssAttrs = buildXssAttrs(name, attrs, payload);
          const ref = UI[`create${name}`](variant, xssAttrs);
          expect(ref).not.toBeNull();
          const el = ref.getElement();

          try {
            expect(window.__xss).toBeUndefined();
            expect(el.querySelectorAll('script').length).toBe(0);

            if (name !== 'Image') {
              expect(el.querySelectorAll('img').length).toBe(0);
            } else {
              const imgs = Array.from(el.querySelectorAll('img'));
              for (const img of imgs) {
                expect(img.hasAttribute('onerror')).toBe(false);
              }
            }

            // Ensure no injected onmouseover/onerror attributes anywhere in subtree
            const allNodes = [el, ...Array.from(el.querySelectorAll('*'))];
            for (const node of allNodes) {
              expect(node.hasAttribute('onmouseover')).toBe(false);
              expect(node.hasAttribute('onerror')).toBe(false);
            }

            expect(el.getAttribute('aria-label')).toBe(payload);
            if (name === 'Image') {
              expect(ref.getAlt()).toBe(payload);
            } else if (name === 'Input' || name === 'Textarea') {
              const field = ref.getInputElement();
              expect(field.value).toBe(payload);
              expect(field.placeholder).toBe(payload);
              expect(el.textContent).toContain(payload);
            } else if (name === 'Form' || ['Row', 'Column', 'Grid', 'Stack', 'Dynamic', 'Text', 'Button', 'Card', 'Banner', 'Table', 'Select', 'Checkbox', 'Radio', 'Link', 'List', 'Dialog', 'Accordion', 'Loader', 'Nav', 'Header', 'Main', 'Section', 'Footer'].includes(name)) {
              expect(el.textContent).toContain(payload);
            }
          } finally {
            ref.destroy();
          }
        }
      }
    );
  });

  // =========================================================================
  // 6. Registry Parity (D:\CODE\Html\Editor\widgets.json)
  // =========================================================================
  describe('6. Registry Parity (D:\\CODE\\Html\\Editor\\widgets.json)', () => {
    const widgetsJsonPath = path.resolve(process.cwd(), '../../Editor/widgets.json');
    const widgetsJson = JSON.parse(fs.readFileSync(widgetsJsonPath, 'utf8'));

    it('matches ShapeRegistry (16 shapes), StrokeRegistry (10 strokes), and shapeSafePadding 100%', () => {
      const liveShapes = ShapeRegistry.list();
      const liveStrokes = StrokeRegistry.list();

      expect(liveShapes).toHaveLength(16);
      expect(liveStrokes).toHaveLength(10);
      expect(widgetsJson.shapes).toEqual(liveShapes);
      expect(widgetsJson.strokes).toEqual(liveStrokes);

      for (const shapeName of liveShapes) {
        const ShapeClass = ShapeRegistry.get(shapeName);
        const instance = new ShapeClass();
        const p1 = instance.getSafePadding(200, 100);
        const p2 = instance.getSafePadding(400, 200);
        const entry = widgetsJson.shapeSafePadding[shapeName];
        expect(entry, `Missing shapeSafePadding for ${shapeName}`).toBeDefined();
        if (entry.mode === 'fixed') {
          expect({ top: entry.top, right: entry.right, bottom: entry.bottom, left: entry.left }).toEqual(p1);
          expect(p1).toEqual(p2);
        } else {
          expect(entry.mode).toBe('formula');
          expect(entry.sample200x100).toEqual(p1);
          expect(entry.sample400x200).toEqual(p2);
        }
      }
    });

    it('matches Gateway._components, UI.js methods, and all 32 *DEFINITION exports 100%', () => {
      expect(Object.keys(widgetsJson.widgets)).toHaveLength(32);
      expect(Gateway._components.size).toBe(32);

      for (const spec of WIDGET_SPECS) {
        const { name, def } = spec;
        const w = widgetsJson.widgets[name];
        const gwEntry = Gateway._components.get(name.toLowerCase());

        expect(w, `widgets.json missing ${name}`).toBeDefined();
        expect(gwEntry, `Gateway._components missing ${name}`).toBeDefined();

        expect(w.createMethod).toBe(`UI.${gwEntry.createMethod}`);
        expect(typeof UI[gwEntry.createMethod]).toBe('function');
        expect(typeof UI[gwEntry.registerMethod]).toBe('function');

        expect(w.defaultReturnReference).toBe(Boolean(def.defaultReturnReference));
        expect(gwEntry.defaultReturnReference).toBe(Boolean(def.defaultReturnReference));

        expect(w.defaultVariant).toBe(def.defaultVariant ?? '');
        expect(w.variants).toEqual(Array.from(def.registry.keys()));
        expect(w.variants).toEqual(Array.from(gwEntry.registry.keys()));

        const hasShapeSupport = Boolean(def.shapeComponentClass && def.allowedShapes !== undefined);
        expect(w.hasShapeSupport).toBe(hasShapeSupport);
        expect(w.allowedShapes).toEqual(hasShapeSupport ? def.allowedShapes : null);

        if (hasShapeSupport) {
          if (NEUTRAL_SURFACE_WIDGETS.has(name)) {
            expect(w.defaultFill).toEqual({ light: '#ffffff', dark: '#1e293b' });
            expect(w.defaultStroke).toEqual({
              type: 'solid',
              width: 1,
              colorLight: '#cbd5e1',
              colorDark: '#334155',
            });
          } else {
            expect(w.defaultFill).toBe('#2563eb');
            expect(w.defaultStroke).toEqual({
              type: 'solid',
              width: 2,
              colorLight: '#111111',
              colorDark: '#ffffff',
            });
          }
          expect(w.supportedInteractionStates).toEqual([
            'hover',
            'active',
            'focus',
            'disabled',
            'invalid',
            'selected',
          ]);
        } else {
          expect(w.defaultFill).toBeNull();
          expect(w.defaultStroke).toBeNull();
          expect(w.supportedInteractionStates).toEqual([]);
        }

        expect(w.hasChildrenInSchema).toBe(
          Object.prototype.hasOwnProperty.call(def.schema, 'children')
        );
        expect(w.attributes).toEqual(def.schema);
      }
    });

    it('matches builtins metadata against live Gateway._components', () => {
      expect(Object.keys(widgetsJson.builtins)).toEqual([
        'Row',
        'Column',
        'Grid',
        'Stack',
        'Group',
        'Dynamic',
      ]);
      for (const [key, meta] of Object.entries(widgetsJson.builtins)) {
        const exists = Gateway._components.has(key.toLowerCase());
        expect(meta.existsInFramework).toBe(exists);
        if (exists) {
          expect(meta.status).toBe('implemented');
          expect(typeof UI[`create${key}`]).toBe('function');
        } else {
          expect(key).toBe('Group');
          expect(meta.status).toBe('ir-only');
        }
      }
    });
  });
});
