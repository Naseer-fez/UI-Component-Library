// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { UI, Identifiers } from '../UI.js';
import { Button } from '../Components/Button/Button.js';
import { Input } from '../Components/Input/Input.js';
import { Form } from '../Components/FormControls/Form.js';
import { Row } from '../Components/Layout/Row.js';
import { Dynamic } from '../Components/Layout/Dynamic.js';
import { Stack } from '../Components/Layout/Stack.js';
import { Card } from '../Components/Card/Card.js';
import { Grid } from '../Components/Layout/Grid.js';
import { Section } from '../Components/Landmarks/Section.js';

function mockMatchMedia(matches) {
  const orig = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: Boolean(matches) && String(query).includes('prefers-reduced-motion'),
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

function readFrameworkCss(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('QA Layout, Containers, Nesting & Landmarks Matrix', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.body.className = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  // ===========================================================================
  // 1. Row & Column Permutation Matrix
  // ===========================================================================
  describe('1. Row & Column Matrix', () => {
    it('supports all padding forms (number, string, object) across Row and Column', () => {
      const paddingCases = [
        { input: 0, check: (el) => expect(el.style.padding).toBe('0px') },
        { input: 20, check: (el) => expect(el.style.padding).toBe('20px') },
        { input: '8px 16px', check: (el) => expect(el.style.padding).toBe('8px 16px') },
        { input: '1rem 2rem 0.5rem', check: (el) => expect(el.style.padding).toBe('1rem 2rem 0.5rem') },
        {
          input: { top: 4, right: 8, bottom: 12, left: 16 },
          check: (el) => {
            expect(el.style.paddingTop).toBe('4px');
            expect(el.style.paddingRight).toBe('8px');
            expect(el.style.paddingBottom).toBe('12px');
            expect(el.style.paddingLeft).toBe('16px');
          },
        },
        {
          input: { top: '1rem', left: 10 },
          check: (el) => {
            expect(el.style.paddingTop).toBe('1rem');
            expect(el.style.paddingLeft).toBe('10px');
            expect(el.style.paddingRight).toBe('');
            expect(el.style.paddingBottom).toBe('');
          },
        },
      ];

      for (const factory of ['createRow', 'createColumn']) {
        for (const { input, check } of paddingCases) {
          const ref = UI[factory]({ padding: input, children: [] });
          expect(ref).not.toBeNull();
          check(ref.getElement());
          ref.destroy();
        }
      }
    });

    it('supports gap, rowGap, columnGap, flexShrink, order, overflow (string & {x,y}), and wrap permutations', () => {
      const overflowCases = [
        { input: 'hidden', check: (el) => expect(el.style.overflow).toBe('hidden') },
        { input: 'auto', check: (el) => expect(el.style.overflow).toBe('auto') },
        {
          input: { x: 'hidden', y: 'auto' },
          check: (el) => {
            expect(el.style.overflowX).toBe('hidden');
            expect(el.style.overflowY).toBe('auto');
          },
        },
        {
          input: { x: 'scroll' },
          check: (el) => {
            expect(el.style.overflowX).toBe('scroll');
          },
        },
      ];

      const wrapCases = [
        { input: true, expected: 'wrap' },
        { input: false, expected: 'nowrap' },
        { input: 'wrap', expected: 'wrap' },
        { input: 'nowrap', expected: 'nowrap' },
        { input: 'reverse', expected: 'wrap-reverse' },
        { input: 'wrap-reverse', expected: 'wrap-reverse' },
      ];

      for (const factory of ['createRow', 'createColumn']) {
        for (const ov of overflowCases) {
          for (const wr of wrapCases) {
            const ref = UI[factory]({
              gap: 12,
              rowGap: 6,
              columnGap: '1.5rem',
              flexShrink: 0,
              order: 3,
              overflow: ov.input,
              wrap: wr.input,
              children: [],
            });
            const el = ref.getElement();
            expect(el.style.gap).toBe('12px');
            expect(el.style.rowGap).toBe('6px');
            expect(el.style.columnGap).toBe('1.5rem');
            expect(el.style.flexShrink).toBe('0');
            expect(el.style.order).toBe('3');
            ov.check(el);
            expect(el.style.flexWrap).toBe(wr.expected);
            ref.destroy();
          }
        }
      }
    });

    it('supports live setDirection("row" <-> "column") and setLayout(partial) with === ref chaining', () => {
      const row = UI.createRow({
        gap: 8,
        padding: 10,
        align: 'start',
        justify: 'start',
        children: ['Item 1', 'Item 2'],
      });
      const el = row.getElement();
      expect(el.classList.contains('fw-row')).toBe(true);
      expect(el.classList.contains('fw-column')).toBe(false);

      expect(row.setDirection('column')).toBe(row);
      expect(el.classList.contains('fw-column')).toBe(true);
      expect(el.classList.contains('fw-row')).toBe(false);
      expect(el.style.flexDirection).toBe('column');

      expect(row.setDirection('row')).toBe(row);
      expect(el.classList.contains('fw-row')).toBe(true);
      expect(el.classList.contains('fw-column')).toBe(false);
      expect(el.style.flexDirection).toBe('row');

      // setLayout partial updates including reverse + direction + spacing + overflow + wrap
      expect(
        row.setLayout({
          direction: 'column',
          reverse: true,
          gap: '1rem',
          rowGap: 14,
          columnGap: 18,
          padding: { top: 6, right: 12, bottom: 6, left: 12 },
          alignItems: 'center',
          justifyContent: 'between',
          wrap: 'reverse',
          flexShrink: 0,
          order: -1,
          overflow: { x: 'hidden', y: 'scroll' },
          dimensions: { width: 320, minHeight: 100 },
        })
      ).toBe(row);

      expect(el.classList.contains('fw-column')).toBe(true);
      expect(el.classList.contains('fw-column--reverse')).toBe(true);
      expect(el.style.flexDirection).toBe('column-reverse');
      expect(el.style.gap).toBe('1rem');
      expect(el.style.rowGap).toBe('14px');
      expect(el.style.columnGap).toBe('18px');
      expect(el.style.paddingTop).toBe('6px');
      expect(el.style.paddingRight).toBe('12px');
      expect(el.style.alignItems).toBe('center');
      expect(el.style.justifyContent).toBe('space-between');
      expect(el.style.flexWrap).toBe('wrap-reverse');
      expect(el.style.flexShrink).toBe('0');
      expect(el.style.order).toBe('-1');
      expect(el.style.overflowX).toBe('hidden');
      expect(el.style.overflowY).toBe('scroll');
      expect(el.style.width).toBe('320px');
      expect(el.style.minHeight).toBe('100px');

      // Flipping reverse off and switching back to row
      row.setLayout({ reverse: false, direction: 'row' });
      expect(el.classList.contains('fw-row--reverse')).toBe(false);
      expect(el.classList.contains('fw-column--reverse')).toBe(false);
      expect(el.style.flexDirection).toBe('row');

      // Column starting as column switching to row and back
      const col = UI.createColumn({ children: [] });
      expect(col.getElement().classList.contains('fw-column')).toBe(true);
      expect(col.setDirection('row')).toBe(col);
      expect(col.getElement().classList.contains('fw-row')).toBe(true);
      expect(col.getElement().style.flexDirection).toBe('row');
      expect(col.setDirection('column')).toBe(col);
      expect(col.getElement().classList.contains('fw-column')).toBe(true);
      expect(col.getElement().style.flexDirection).toBe('column');

      row.destroy();
      col.destroy();
    });

    it('rejects invalid direction and invalid target/element cleanly', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const row = UI.createRow({ children: [] });
      expect(row.setDirection('diagonal')).toBe(row);
      expect(errSpy).toHaveBeenCalled();
      row.destroy();

      const badRow = UI.createRow({ element: '#missing-row-el', children: [] });
      expect(badRow).toBeNull();
    });
  });

  // ===========================================================================
  // 2. Grid Permutation Matrix
  // ===========================================================================
  describe('2. Grid Matrix', () => {
    it('handles numeric vs CSS track-string columns/rows and gap/rowGap/columnGap permutations', () => {
      const numericCases = [
        { columns: 1, rows: 1, expCols: 'repeat(1, minmax(0, 1fr))', expRows: 'repeat(1, auto)' },
        { columns: 3, rows: 2, expCols: 'repeat(3, minmax(0, 1fr))', expRows: 'repeat(2, auto)' },
        { columns: 6, rows: 4, expCols: 'repeat(6, minmax(0, 1fr))', expRows: 'repeat(4, auto)' },
      ];
      for (const c of numericCases) {
        const g = UI.createGrid({
          columns: c.columns,
          rows: c.rows,
          gap: 12,
          rowGap: 8,
          columnGap: 16,
        });
        const el = g.getElement();
        expect(el.style.gridTemplateColumns).toBe(c.expCols);
        expect(el.style.gridTemplateRows).toBe(c.expRows);
        expect(el.style.gap).toBe('12px');
        expect(el.style.rowGap).toBe('8px');
        expect(el.style.columnGap).toBe('16px');
        g.destroy();
      }

      const trackCases = [
        { columns: '200px 1fr 2fr', rows: '64px 1fr auto' },
        { columns: 'repeat(auto-fit, minmax(140px, 1fr))', rows: 'minmax(80px, auto)' },
      ];
      for (const t of trackCases) {
        const g = UI.createGrid({
          columns: t.columns,
          rows: t.rows,
          gap: '1rem',
          rowGap: '0.5rem',
          columnGap: '2rem',
        });
        const el = g.getElement();
        expect(el.style.gridTemplateColumns).toBe(t.columns);
        expect(el.style.gridTemplateRows).toBe(t.rows);
        expect(el.style.gap).toBe('1rem');
        expect(el.style.rowGap).toBe('0.5rem');
        expect(el.style.columnGap).toBe('2rem');
        g.destroy();
      }
    });

    it('applies all alignItems, justifyContent, justifyItems, and autoFlow permutations', () => {
      const alignValues = [
        ['start', 'start'],
        ['end', 'end'],
        ['center', 'center'],
        ['stretch', 'stretch'],
        ['baseline', 'baseline'],
      ];
      const justifyContentValues = [
        ['start', 'start'],
        ['end', 'end'],
        ['center', 'center'],
        ['stretch', 'stretch'],
        ['between', 'space-between'],
        ['around', 'space-around'],
        ['evenly', 'space-evenly'],
      ];
      const autoFlowValues = ['row', 'column', 'dense', 'row dense', 'column dense'];

      for (const [alignIn, alignOut] of alignValues) {
        for (const [justIn, justOut] of justifyContentValues) {
          const g = UI.createGrid({
            columns: 2,
            alignItems: alignIn,
            justifyContent: justIn,
            justifyItems: alignIn,
          });
          const el = g.getElement();
          expect(el.style.alignItems).toBe(alignOut);
          expect(el.style.justifyContent).toBe(justOut);
          expect(el.style.justifyItems).toBe(alignOut);
          g.destroy();
        }
      }

      for (const flow of autoFlowValues) {
        const g = UI.createGrid({ columns: 3, autoFlow: flow });
        expect(g.getElement().style.gridAutoFlow).toBe(flow);
        g.destroy();
      }
    });

    it('supports append(), insert(), pop(), remove(), clear(), getChildren(), and destroy() ownership semantics', () => {
      const extRef = UI.createButton('pill', { content: 'External', reference: false, autoAppend: false });
      const extDestroySpy = vi.spyOn(extRef, 'destroy');

      const g = UI.createGrid({
        columns: 3,
        children: [{ component: 'text', content: 'Initial' }],
      });
      const ownedInitial = g.get(0);
      const ownedDestroySpy = vi.spyOn(ownedInitial, 'destroy');

      const nodeA = document.createElement('div');
      nodeA.textContent = 'A';
      const nodeB = document.createElement('div');
      nodeB.textContent = 'B';
      const nodeC = document.createElement('div');
      nodeC.textContent = 'C';

      expect(g.append(nodeA, extRef)).toBe(g);
      expect(g.insert(1, nodeB)).toBe(g);
      expect(g.insert(4, nodeC)).toBe(g);
      expect(g.getChildren()).toEqual([ownedInitial, nodeB, nodeA, extRef, nodeC]);
      expect(Array.from(g.getElement().children)).toEqual([
        ownedInitial.getElement(),
        nodeB,
        nodeA,
        extRef.getElement(),
        nodeC,
      ]);

      expect(g.pop()).toBe(nodeC);
      expect(nodeC.parentNode).toBeNull();
      expect(g.remove(2)).toBe(nodeA);
      expect(nodeA.parentNode).toBeNull();
      expect(g.remove(2)).toBe(extRef);
      expect(extDestroySpy).not.toHaveBeenCalled();
      expect(g.getChildren()).toEqual([ownedInitial, nodeB]);

      expect(g.clear()).toBe(g);
      expect(g.getChildren()).toEqual([]);
      expect(ownedDestroySpy).toHaveBeenCalledTimes(1);
      expect(g.pop()).toBeNull();

      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(g.remove(0)).toBeNull();
      expect(g.insert(5, nodeA)).toBe(g);
      expect(errSpy).toHaveBeenCalled();

      g.destroy();
      extRef.destroy();
    });
  });

  // ===========================================================================
  // 3. Stack Permutation Matrix
  // ===========================================================================
  describe('3. Stack Matrix', () => {
    it('handles all pinEdges combinations (top, right, bottom, left, all 4, none) and zIndex ordering', () => {
      const stack = UI.createStack({
        zIndex: 5,
        children: [
          { component: 'text', content: 'Base (none)', zIndex: 1 },
          { component: 'text', content: 'Top only', pinEdges: { top: true }, zIndex: 2 },
          { component: 'text', content: 'Right only', pinEdges: { right: 12 }, zIndex: 3 },
          { component: 'text', content: 'Bottom only', pinEdges: { bottom: '1rem' }, zIndex: 4 },
          { component: 'text', content: 'Left only', pinEdges: { left: 0 }, zIndex: 5 },
          {
            component: 'text',
            content: 'All 4',
            pinEdges: { top: 4, right: 8, bottom: 4, left: 8 },
            zIndex: 99,
          },
          { component: 'text', content: 'Empty pinEdges', pinEdges: {}, zIndex: 0 },
        ],
      });

      const el = stack.getElement();
      expect(el.style.zIndex).toBe('5');
      const items = Array.from(el.children);
      expect(items).toHaveLength(7);

      // 0: none -> layered
      expect(items[0].classList.contains('fw-stack__item--layered')).toBe(true);
      expect(items[0].classList.contains('fw-stack__item--pinned')).toBe(false);
      expect(items[0].style.gridColumn).toBe('1');
      expect(items[0].style.gridRow).toBe('1');
      expect(items[0].style.zIndex).toBe('1');

      // 1: top only
      expect(items[1].classList.contains('fw-stack__item--pinned')).toBe(true);
      expect(items[1].style.position).toBe('absolute');
      expect(items[1].style.top).toBe('0px');
      expect(items[1].style.right).toBe('');
      expect(items[1].style.bottom).toBe('');
      expect(items[1].style.left).toBe('');
      expect(items[1].style.zIndex).toBe('2');

      // 2: right only
      expect(items[2].style.position).toBe('absolute');
      expect(items[2].style.right).toBe('12px');
      expect(items[2].style.top).toBe('');
      expect(items[2].style.zIndex).toBe('3');

      // 3: bottom only
      expect(items[3].style.position).toBe('absolute');
      expect(items[3].style.bottom).toBe('1rem');
      expect(items[3].style.zIndex).toBe('4');

      // 4: left only
      expect(items[4].style.position).toBe('absolute');
      expect(items[4].style.left).toBe('0px');
      expect(items[4].style.zIndex).toBe('5');

      // 5: all 4
      expect(items[5].style.position).toBe('absolute');
      expect(items[5].style.top).toBe('4px');
      expect(items[5].style.right).toBe('8px');
      expect(items[5].style.bottom).toBe('4px');
      expect(items[5].style.left).toBe('8px');
      expect(items[5].style.zIndex).toBe('99');

      // 6: empty pinEdges -> layered
      expect(items[6].classList.contains('fw-stack__item--layered')).toBe(true);
      expect(items[6].style.zIndex).toBe('0');

      // Detaching cleans stack item classes
      const popped = stack.pop();
      expect(popped.getElement().classList.contains('fw-stack__item')).toBe(false);
      stack.destroy();
    });

    it('covers the full 3x3 alignHorizontal x alignVertical matrix at container and per-child level', () => {
      const horiz = [
        ['left', 'start'],
        ['center', 'center'],
        ['right', 'end'],
      ];
      const vert = [
        ['top', 'start'],
        ['center', 'center'],
        ['bottom', 'end'],
      ];

      for (const [hIn, hOut] of horiz) {
        for (const [vIn, vOut] of vert) {
          const child = document.createElement('div');
          child.textContent = `${hIn}-${vIn}`;
          const stack = UI.createStack({
            alignHorizontal: hIn,
            alignVertical: vIn,
            children: [
              {
                child,
                alignHorizontal: hIn,
                alignVertical: vIn,
              },
            ],
          });

          const el = stack.getElement();
          expect(el.style.justifyItems).toBe(hOut);
          expect(el.style.alignItems).toBe(vOut);
          expect(child.style.justifySelf).toBe(hOut);
          expect(child.style.alignSelf).toBe(vOut);
          stack.destroy();
        }
      }
    });
  });

  // ===========================================================================
  // 4. Dynamic Permutation Matrix
  // ===========================================================================
  describe('4. Dynamic Matrix', () => {
    it('supports all 7 transition presets, custom durationMs & easing, and prefers-reduced-motion bypass', () => {
      vi.useFakeTimers();
      const presets = ['none', 'fade', 'slide-up', 'slide-down', 'slide-left', 'slide-right', 'scale'];

      const restoreOff = mockMatchMedia(false);
      for (const preset of presets) {
        const dyn = UI.createDynamic({
          defaultView: 'a',
          transition: { preset, durationMs: 250, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          views: {
            a: { component: 'text', content: 'View A' },
            b: { component: 'text', content: 'View B' },
          },
        });
        const viewB = dyn.getView('b').getElement();
        dyn.switchView('b');

        if (preset === 'none') {
          expect(viewB.className).not.toContain('fw-dynamic--anim-');
        } else {
          expect(viewB.classList.contains(`fw-dynamic--anim-${preset}`)).toBe(true);
          expect(viewB.style.getPropertyValue('--fw-dynamic-duration')).toBe('250ms');
          expect(viewB.style.getPropertyValue('--fw-dynamic-easing')).toBe('cubic-bezier(0.2, 0.8, 0.2, 1)');
          vi.advanceTimersByTime(260);
          expect(viewB.classList.contains(`fw-dynamic--anim-${preset}`)).toBe(false);
        }
        dyn.destroy();
      }
      restoreOff();

      // prefers-reduced-motion: reduce bypasses animation class on all animated presets
      const restoreOn = mockMatchMedia(true);
      for (const preset of presets.filter((p) => p !== 'none')) {
        const dyn = UI.createDynamic({
          defaultView: 'a',
          transition: { preset, durationMs: 300, easing: 'linear' },
          views: {
            a: { component: 'text', content: 'A' },
            b: { component: 'text', content: 'B' },
          },
        });
        const viewB = dyn.getView('b').getElement();
        dyn.switchView('b');
        expect(viewB.classList.contains(`fw-dynamic--anim-${preset}`)).toBe(false);
        dyn.destroy();
      }
      restoreOn();
    });

    it('handles rapid view switching (idle -> loading -> error -> idle), aria-hidden, callbacks, events, and input state preservation', () => {
      vi.useFakeTimers();
      const restoreOff = mockMatchMedia(false);

      const inputRef = UI.createInput('rectangle', {
        name: 'draft',
        placeholder: 'Draft message',
        reference: false,
        autoAppend: false,
      });
      const inputEl = inputRef.getInputElement();
      const idleContainer = document.createElement('div');
      idleContainer.style.display = 'flex';
      idleContainer.appendChild(inputRef.getElement());

      const loadingRef = UI.createText('default', { content: 'Loading...', reference: false, autoAppend: false });
      const errorRef = UI.createText('default', { content: 'Error!', reference: false, autoAppend: false });

      const onViewChange = vi.fn();
      const eventPayloads = [];

      const dyn = UI.createDynamic({
        defaultView: 'idle',
        transition: { preset: 'slide-up', durationMs: 200, easing: 'ease-out' },
        onViewChange,
        views: {
          idle: idleContainer,
          loading: loadingRef,
          error: errorRef,
        },
      });

      const dynEl = dyn.getElement();
      dynEl.addEventListener('fw:viewchange', (e) => eventPayloads.push(e.detail));

      // Simulate typing into the Input inside view A ('idle')
      inputEl.value = 'typed-before-switch';
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));

      // Rapid switching without waiting for animation timer
      expect(dyn.switchView('loading')).toBe(true);
      expect(idleContainer.getAttribute('aria-hidden')).toBe('true');
      expect(idleContainer.hidden).toBe(true);
      expect(idleContainer.style.display).toBe('none');
      expect(loadingRef.getElement().getAttribute('aria-hidden')).toBe('false');
      expect(loadingRef.getElement().classList.contains('fw-dynamic--anim-slide-up')).toBe(true);

      expect(dyn.switchView('error')).toBe(true);
      // Previous view's in-flight animation class stripped immediately
      expect(loadingRef.getElement().classList.contains('fw-dynamic--anim-slide-up')).toBe(false);
      expect(loadingRef.getElement().getAttribute('aria-hidden')).toBe('true');
      expect(errorRef.getElement().getAttribute('aria-hidden')).toBe('false');
      expect(errorRef.getElement().classList.contains('fw-dynamic--anim-slide-up')).toBe(true);

      expect(dyn.switchView('idle')).toBe(true);
      expect(errorRef.getElement().classList.contains('fw-dynamic--anim-slide-up')).toBe(false);
      expect(errorRef.getElement().getAttribute('aria-hidden')).toBe('true');
      expect(idleContainer.getAttribute('aria-hidden')).toBe('false');
      expect(idleContainer.hidden).toBe(false);
      expect(idleContainer.style.display).toBe('flex');

      // DOM node & input value preserved identically
      expect(dynEl.contains(inputEl)).toBe(true);
      expect(idleContainer.querySelector('input')).toBe(inputEl);
      expect(inputEl.value).toBe('typed-before-switch');

      expect(onViewChange).toHaveBeenCalledTimes(3);
      expect(onViewChange).toHaveBeenNthCalledWith(1, 'loading', 'idle', dyn);
      expect(onViewChange).toHaveBeenNthCalledWith(2, 'error', 'loading', dyn);
      expect(onViewChange).toHaveBeenNthCalledWith(3, 'idle', 'error', dyn);

      expect(eventPayloads).toEqual([
        { view: 'loading', prevView: 'idle' },
        { view: 'error', prevView: 'loading' },
        { view: 'idle', prevView: 'error' },
      ]);

      vi.advanceTimersByTime(250);
      expect(idleContainer.classList.contains('fw-dynamic--anim-slide-up')).toBe(false);

      // show / hide / toggle
      expect(dyn.hide()).toBe(dyn);
      expect(dynEl.hidden).toBe(true);
      expect(dynEl.style.display).toBe('none');
      expect(dyn.show()).toBe(dyn);
      expect(dynEl.hidden).toBe(false);
      expect(dynEl.style.display).toBe('');
      expect(dyn.toggle()).toBe(dyn);
      expect(dynEl.hidden).toBe(true);
      expect(dyn.toggle()).toBe(dyn);
      expect(dynEl.hidden).toBe(false);

      // destroy tears down ALL views (active AND inactive)
      const inputDestroySpy = vi.spyOn(inputRef, 'destroy');
      const loadingDestroySpy = vi.spyOn(loadingRef, 'destroy');
      const errorDestroySpy = vi.spyOn(errorRef, 'destroy');

      dyn.destroy();
      expect(loadingDestroySpy).toHaveBeenCalledTimes(1);
      expect(errorDestroySpy).toHaveBeenCalledTimes(1);
      expect(dynEl.children.length).toBe(0);
      expect(dyn.getCurrentView()).toBeNull();
      // Note: inputRef was inside native idleContainer, so clean it up explicitly
      expect(inputDestroySpy).not.toHaveBeenCalled();
      inputRef.destroy();
      restoreOff();
    });

    it('destroy() destroys ALL ComponentReference views (both active and inactive) and nested configs', () => {
      const refA = UI.createButton('pill', { content: 'A', reference: false, autoAppend: false });
      const refB = UI.createButton('pill', { content: 'B', reference: false, autoAppend: false });
      const spyA = vi.spyOn(refA, 'destroy');
      const spyB = vi.spyOn(refB, 'destroy');
      const rowDestroySpy = vi.spyOn(Row.prototype, 'destroy');

      const dyn = UI.createDynamic({
        defaultView: 'a',
        views: {
          a: refA,
          b: refB,
          c: { component: 'row', children: ['C'] },
        },
      });

      dyn.destroy();
      expect(spyA).toHaveBeenCalledTimes(1);
      expect(spyB).toHaveBeenCalledTimes(1);
      expect(rowDestroySpy).toHaveBeenCalledTimes(1);
      expect(dyn.getElement().children.length).toBe(0);
    });
  });

  // ===========================================================================
  // 5. Deep Nesting Stress Test
  // ===========================================================================
  describe('5. Deep Nesting Stress Test', () => {
    it('declares box-sizing: border-box across all Layout, Card, Overlay, and Landmark stylesheets', () => {
      const cssFiles = [
        ['../Components/Layout/layout.css', '.fw-layout'],
        ['../Components/Layout/grid.css', '.fw-grid'],
        ['../Components/Layout/stack.css', '.fw-stack'],
        ['../Components/Layout/dynamic.css', '.fw-dynamic'],
        ['../Components/Card/card.css', '.fw-card'],
        ['../Components/Overlay/overlay.css', '.fw-dialog'],
        ['../Components/Landmarks/landmarks.css', '.fw-main'],
      ];
      for (const [file, selector] of cssFiles) {
        const css = readFrameworkCss(file);
        expect(css, `${file} must declare box-sizing: border-box`).toContain('box-sizing: border-box');
        expect(css, `${file} must contain ${selector}`).toContain(selector);
      }
    });

    it('nests Main -> Section -> Grid -> Card (initial children AND append/clear) -> Stack -> Dynamic -> Row<->Column -> Form -> Input/Button with zero unwrapping errors and full recursive destroy()', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const submitSpy = vi.fn();
      const btnClickSpy = vi.fn();

      const sectionDestroySpy = vi.spyOn(Section.prototype, 'destroy');
      const gridDestroySpy = vi.spyOn(Grid.prototype, 'destroy');
      const cardDestroySpy = vi.spyOn(Card.prototype, 'destroy');
      const stackDestroySpy = vi.spyOn(Stack.prototype, 'destroy');
      const dynamicDestroySpy = vi.spyOn(Dynamic.prototype, 'destroy');
      const rowDestroySpy = vi.spyOn(Row.prototype, 'destroy');
      const formDestroySpy = vi.spyOn(Form.prototype, 'destroy');
      const inputDestroySpy = vi.spyOn(Input.prototype, 'destroy');
      const buttonDestroySpy = vi.spyOn(Button.prototype, 'destroy');

      const buildStackConfig = (idPrefix) => ({
        component: 'stack',
        identifiers: { id: `${idPrefix}-stack` },
        children: [
          {
            component: 'dynamic',
            identifiers: { id: `${idPrefix}-dyn` },
            defaultView: 'formView',
            views: {
              formView: {
                component: 'row',
                identifiers: { id: `${idPrefix}-row` },
                gap: 8,
                padding: 8,
                children: [
                  {
                    component: 'form',
                    identifiers: { id: `${idPrefix}-form` },
                    onSubmit: submitSpy,
                    children: [
                      {
                        component: 'input',
                        variant: 'rectangle',
                        attributes: {
                          identifiers: { id: `${idPrefix}-input` },
                          name: 'username',
                          placeholder: 'Username',
                        },
                      },
                      {
                        component: 'button',
                        variant: 'pill',
                        attributes: {
                          identifiers: { id: `${idPrefix}-btn` },
                          type: 'submit',
                          content: 'Submit',
                          events: { click: btnClickSpy },
                        },
                      },
                    ],
                  },
                ],
              },
              summaryView: {
                component: 'text',
                content: 'Saved!',
              },
            },
          },
          {
            component: 'text',
            content: 'Overlay Badge',
            pinEdges: { top: 4, right: 4 },
            zIndex: 10,
          },
        ],
      });

      const mainRef = UI.createMain('default', {
        identifiers: { id: 'deep-main' },
        padding: 16,
        reference: false,
        children: [
          {
            component: 'section',
            identifiers: { id: 'deep-section' },
            padding: 12,
            children: [
              {
                component: 'grid',
                identifiers: { id: 'deep-grid' },
                columns: 2,
                gap: 16,
                children: [
                  {
                    component: 'card',
                    variant: 'rectangle',
                    identifiers: { id: 'deep-card-initial' },
                    dimensions: { width: 340, height: 'auto' },
                    children: [buildStackConfig('init')],
                  },
                ],
              },
            ],
          },
        ],
      });

      expect(mainRef).not.toBeNull();
      expect(errSpy).not.toHaveBeenCalled();

      const mainEl = mainRef.getElement();
      expect(mainEl.tagName).toBe('MAIN');

      // Verify full initial hierarchy mounted cleanly
      const sectionEl = mainEl.querySelector('#deep-section');
      const gridEl = mainEl.querySelector('#deep-grid');
      const cardInitEl = mainEl.querySelector('#deep-card-initial');
      const stackEl = mainEl.querySelector('#init-stack');
      const dynEl = mainEl.querySelector('#init-dyn');
      const rowEl = mainEl.querySelector('#init-row');
      const formEl = mainEl.querySelector('#init-form');
      const inputEl = mainEl.querySelector('#init-input');
      const btnEl = mainEl.querySelector('#init-btn');

      expect(sectionEl?.tagName).toBe('SECTION');
      expect(gridEl?.classList.contains('fw-grid')).toBe(true);
      expect(cardInitEl?.classList.contains('fw-card')).toBe(true);
      expect(stackEl?.classList.contains('fw-stack')).toBe(true);
      expect(dynEl?.classList.contains('fw-dynamic')).toBe(true);
      expect(rowEl?.classList.contains('fw-row')).toBe(true);
      expect(formEl?.tagName).toBe('FORM');
      expect(inputEl?.querySelector('input')?.tagName).toBe('INPUT');
      expect(btnEl?.tagName).toBe('BUTTON');

      // Exercise live Row <-> Column toggle via Identifiers ref
      const rowRef = Identifiers.get('init-row');
      expect(rowRef).toBeDefined();
      rowRef.setDirection('column');
      expect(rowEl.classList.contains('fw-column')).toBe(true);
      expect(rowEl.style.flexDirection).toBe('column');
      rowRef.setDirection('row');
      expect(rowEl.classList.contains('fw-row')).toBe(true);

      // Clicking <button type="submit"> inside <form> natively triggers submit once
      const nativeInput = inputEl.querySelector('input');
      nativeInput.value = 'alice';
      btnEl.click();
      expect(btnClickSpy).toHaveBeenCalledTimes(1);
      expect(submitSpy).toHaveBeenCalledTimes(1);
      expect(submitSpy.mock.calls[0][1]).toEqual({ username: 'alice' });

      // Switch Dynamic view and back, confirming input state preserved
      const dynRef = Identifiers.get('init-dyn');
      dynRef.switchView('summaryView');
      expect(rowEl.getAttribute('aria-hidden')).toBe('true');
      dynRef.switchView('formView');
      expect(rowEl.getAttribute('aria-hidden')).toBe('false');
      expect(nativeInput.value).toBe('alice');

      // Now test Card via append() / clear() inside the same Grid
      const gridRef = Identifiers.get('deep-grid');
      const dynamicCard = UI.createCard('rectangle', {
        identifiers: { id: 'deep-card-dynamic' },
        dimensions: { width: 340, height: 'auto' },
        autoAppend: false,
        reference: false,
      });
      gridRef.append(dynamicCard);
      expect(gridEl.contains(dynamicCard.getElement())).toBe(true);

      expect(dynamicCard.append(buildStackConfig('appended'))).toBe(dynamicCard);
      expect(dynamicCard.getChildren()).toHaveLength(1);
      expect(mainEl.querySelector('#appended-form')).not.toBeNull();
      expect(mainEl.querySelector('#appended-input')).not.toBeNull();

      // Card.clear() destroys the appended deep subtree cleanly
      expect(dynamicCard.clear()).toBe(dynamicCard);
      expect(dynamicCard.getChildren()).toEqual([]);
      expect(mainEl.querySelector('#appended-stack')).toBeNull();
      expect(Identifiers.get('appended-stack')).toBeNull();
      expect(Identifiers.get('appended-dyn')).toBeNull();
      expect(Identifiers.get('appended-row')).toBeNull();
      expect(Identifiers.get('appended-form')).toBeNull();

      // Re-append then destroy everything via mainRef.destroy() + dynamicCard.destroy()
      dynamicCard.append(buildStackConfig('reappended'));
      expect(mainEl.querySelector('#reappended-btn')).not.toBeNull();

      mainRef.destroy();
      dynamicCard.destroy();

      expect(sectionDestroySpy).toHaveBeenCalledTimes(1);
      expect(gridDestroySpy).toHaveBeenCalledTimes(1);
      expect(cardDestroySpy).toHaveBeenCalledTimes(2);
      expect(stackDestroySpy).toHaveBeenCalledTimes(3);
      expect(dynamicDestroySpy).toHaveBeenCalledTimes(3);
      expect(rowDestroySpy).toHaveBeenCalledTimes(3);
      expect(formDestroySpy).toHaveBeenCalledTimes(3);
      expect(inputDestroySpy).toHaveBeenCalledTimes(3);
      expect(buttonDestroySpy).toHaveBeenCalledTimes(3);

      // All Identifiers unregistered and listeners dead
      for (const id of [
        'deep-main',
        'deep-section',
        'deep-grid',
        'deep-card-initial',
        'deep-card-dynamic',
        'init-stack',
        'init-dyn',
        'init-row',
        'init-form',
        'init-input',
        'init-btn',
        'reappended-stack',
      ]) {
        expect(Identifiers.get(id)).toBeNull();
      }

      // Clicking / submitting detached elements does not trigger destroyed handlers
      btnEl.click();
      formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      expect(btnClickSpy).toHaveBeenCalledTimes(1);
      expect(submitSpy).toHaveBeenCalledTimes(1);
      expect(errSpy).not.toHaveBeenCalled();
    });
  });

  // ===========================================================================
  // 6. Dialog & Landmarks Matrix
  // ===========================================================================
  describe('6. Dialog & Landmarks Matrix', () => {
    it('tests Dialog open/close/modal backdrop/Escape key/children/append/clear/destroy', () => {
      const extBtn = UI.createButton('pill', { content: 'Ext', reference: false, autoAppend: false });
      const extDestroySpy = vi.spyOn(extBtn, 'destroy');

      const dlg = UI.createDialog('default', {
        modal: true,
        closeOnBackdrop: true,
        padding: { top: 12, right: 16, bottom: 12, left: 16 },
        children: [{ component: 'text', content: 'Initial Body' }, extBtn],
        reference: false,
      });

      const dlgEl = dlg.getElement();
      expect(dlgEl.tagName).toBe('DIALOG');
      expect(dlgEl.style.padding).toBe('12px 16px');
      expect(dlg.getChildren()).toHaveLength(2);

      // append() and clear() preserve === ref identity
      expect(dlg.append('Extra text', { component: 'button', variant: 'rectangle', content: 'OK' })).toBe(dlg);
      expect(dlg.getChildren()).toHaveLength(4);
      expect(dlg.show()).toBe(dlg);

      // Open / close / modal backdrop
      dlg.open(true);
      expect(dlg.isOpen()).toBe(true);
      expect(dlgEl.classList.contains('fw-dialog--open')).toBe(true);

      // Clicking child content does NOT close dialog
      dlgEl.firstElementChild.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(dlg.isOpen()).toBe(true);

      // Clicking dialog backdrop (target === dlgEl) closes dialog
      dlgEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(dlg.isOpen()).toBe(false);
      expect(dlgEl.classList.contains('fw-dialog--open')).toBe(false);

      // Escape key closes open modal dialog
      dlg.open(true);
      expect(dlg.isOpen()).toBe(true);
      dlgEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      expect(dlg.isOpen()).toBe(false);
      expect(dlgEl.classList.contains('fw-dialog--open')).toBe(false);

      // Non-backdrop closeOnBackdrop: false does not close on backdrop click
      const noBackdropDlg = UI.createDialog('default', {
        modal: true,
        closeOnBackdrop: false,
        open: true,
        reference: false,
      });
      noBackdropDlg.getElement().dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(noBackdropDlg.isOpen()).toBe(true);
      noBackdropDlg.destroy();

      // clear() preserves === ref, removes children, destroys owned refs, does not destroy external extBtn
      expect(dlg.clear()).toBe(dlg);
      expect(dlg.getChildren()).toEqual([]);
      expect(extDestroySpy).not.toHaveBeenCalled();

      // ShapedDialog chaining & destroy
      const shapedDlg = UI.createDialog('rectangle', {
        dimensions: { width: 320, height: 180 },
        children: [{ component: 'text', content: 'Shaped' }],
        reference: false,
      });
      expect(shapedDlg.append('More')).toBe(shapedDlg);
      expect(shapedDlg.show()).toBe(shapedDlg);
      expect(shapedDlg.clear()).toBe(shapedDlg);
      shapedDlg.destroy();

      dlg.destroy();
      extBtn.destroy();
    });

    it('tests Nav, Header, Main, Section, Footer: children, padding, variadic append(...), clear(), getChildren(), === ref, and destroy()', () => {
      const landmarks = [
        ['Nav', 'NAV'],
        ['Header', 'HEADER'],
        ['Main', 'MAIN'],
        ['Section', 'SECTION'],
        ['Footer', 'FOOTER'],
      ];

      for (const [name, tag] of landmarks) {
        const extRef = UI.createButton('pill', { content: 'External', reference: false, autoAppend: false });
        const extDestroySpy = vi.spyOn(extRef, 'destroy');

        const ref = UI[`create${name}`]('default', {
          padding: { top: 8, right: 16, bottom: 8, left: 16 },
          children: [{ component: 'text', content: `${name} Init` }, extRef],
          reference: false,
        });

        const el = ref.getElement();
        expect(el.tagName).toBe(tag);
        expect(el.style.padding).toBe('8px 16px');
        expect(ref.getChildren()).toHaveLength(2);

        const ownedTextRef = ref.getChildren()[0];
        const ownedDestroySpy = vi.spyOn(ownedTextRef, 'destroy');

        // Variadic append returns === ref
        const nodeA = document.createElement('span');
        nodeA.textContent = 'A';
        const nodeB = document.createElement('span');
        nodeB.textContent = 'B';
        expect(ref.append(nodeA, nodeB, { component: 'text', content: 'C' })).toBe(ref);
        expect(ref.getChildren()).toHaveLength(5);
        expect(ref.show()).toBe(ref);

        // clear() returns === ref, destroys owned children, detaches external ref without destroying
        expect(ref.clear()).toBe(ref);
        expect(ref.getChildren()).toEqual([]);
        expect(el.children.length).toBe(0);
        expect(ownedDestroySpy).toHaveBeenCalledTimes(1);
        expect(extDestroySpy).not.toHaveBeenCalled();

        // Shaped landmark variant preserves === ref across append/clear/show
        const shapedRef = UI[`create${name}`]('rectangle', {
          dimensions: { width: 300, height: 'auto' },
          children: [{ component: 'text', content: `${name} Shaped` }],
          reference: false,
        });
        expect(shapedRef.append('Extra')).toBe(shapedRef);
        expect(shapedRef.show()).toBe(shapedRef);
        expect(shapedRef.clear()).toBe(shapedRef);
        shapedRef.destroy();

        ref.destroy();
        extRef.destroy();
      }
    });

    it('ensures explicit htmlAttributes/attrs take precedence over top-level data-*, aria-*, and global HTML attributes on Row, Column, Grid, Stack, and Dynamic', () => {
      const factories = [
        ['Row', (attrs) => UI.createRow(attrs)],
        ['Column', (attrs) => UI.createColumn(attrs)],
        ['Grid', (attrs) => UI.createGrid(attrs)],
        ['Stack', (attrs) => UI.createStack(attrs)],
        ['Dynamic', (attrs) => UI.createDynamic({ views: { a: { component: 'text', content: 'A' } }, ...attrs })],
      ];

      for (const [name, create] of factories) {
        const ref = create({
          title: 'from-top-title',
          'data-override': 'from-top',
          'aria-label': 'from-top-aria',
          'data-only-top': 'kept-top',
          htmlAttributes: {
            title: 'from-html-title',
            'data-override': 'from-html-attrs',
            'aria-label': 'from-html-aria',
            'data-extra': 'added-html',
          },
        });
        const el = ref.getElement();
        expect(el.getAttribute('data-override'), `${name} data-override`).toBe('from-html-attrs');
        expect(el.getAttribute('aria-label'), `${name} aria-label`).toBe('from-html-aria');
        expect(el.getAttribute('title'), `${name} title`).toBe('from-html-title');
        expect(el.getAttribute('data-only-top'), `${name} data-only-top`).toBe('kept-top');
        expect(el.getAttribute('data-extra'), `${name} data-extra`).toBe('added-html');
        ref.destroy();
      }
    });
  });
});
