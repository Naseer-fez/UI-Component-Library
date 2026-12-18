// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UI } from '../UI.js';

describe('Overlay, Media, Status, and Landmark components', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  describe('Dialog (<dialog>)', () => {
    it('creates raw <dialog> and supports open/close/toggle/returnValue via reference: false', () => {
      const ref = UI.createDialog('default', {
        content: 'Confirm action?',
        reference: false,
      });
      const el = ref.getElement();
      expect(el.tagName).toBe('DIALOG');
      expect(el.textContent).toContain('Confirm action?');
      expect(ref.isOpen()).toBe(false);

      ref.open();
      expect(ref.isOpen()).toBe(true);
      expect(el.classList.contains('fw-dialog--open')).toBe(true);

      ref.close('accepted');
      expect(ref.isOpen()).toBe(false);
      expect(ref.getReturnValue()).toBe('accepted');

      ref.toggle();
      expect(ref.isOpen()).toBe(true);
      ref.destroy();
    });

    it('creates ShapedDialog with live setters and adopts existing <dialog>', () => {
      const existing = document.createElement('dialog');
      existing.id = 'existing-dlg';
      document.body.appendChild(existing);

      const ref = UI.createDialog('rectangle', {
        element: '#existing-dlg',
        fill: '#1e293b',
        dimensions: { width: 320, height: 180 },
        open: true,
        reference: false,
      });
      expect(ref.getElement()).toBe(existing);
      expect(ref.isOpen()).toBe(true);
      ref.setFill('#0f172a');
      expect(existing.classList.contains('fw-dialog--shaped')).toBe(true);
      expect(existing.style.backgroundColor).toBe('rgb(15, 23, 42)');
      ref.destroy();
    });
  });

  describe('Accordion (<details>/<summary>)', () => {
    it('creates raw <details> with summary, content, open/close/toggle, and disabled state', () => {
      const ref = UI.createAccordion('default', {
        summary: 'FAQ Item',
        content: 'Answer text',
        reference: false,
      });
      const el = ref.getElement();
      expect(el.tagName).toBe('DETAILS');
      expect(ref.getSummary()).toBe('FAQ Item');
      expect(ref.isOpen()).toBe(false);

      ref.open();
      expect(ref.isOpen()).toBe(true);
      ref.setSummary('Updated FAQ');
      expect(ref.getSummary()).toBe('Updated FAQ');

      ref.setDisabled(true);
      ref.close();
      expect(ref.isOpen()).toBe(false);
      ref.open();
      expect(ref.isOpen()).toBe(false);
      ref.destroy();
    });

    it('creates ShapedAccordion and supports hover animation via InteractiveBehaviour', () => {
      const ref = UI.createAccordion('hexagon', {
        summary: 'Shaped Item',
        content: 'Body',
        behaviour: { hoverPull: true, hoverScale: 1.03 },
        reference: false,
      });
      const el = ref.getElement();
      expect(ref.getDetailsElement().tagName).toBe('DETAILS');
      expect(el.querySelector('svg')).not.toBeNull();
      el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 60, right: 200, bottom: 60 });
      el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
      el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 190, clientY: 30 }));
      expect(el.style.transform).toContain('scale(');
      ref.destroy();
    });
  });

  describe('Media (Video, Audio, Canvas)', () => {
    it('creates Video and ShapedVideo with play/pause/setSrc/setPoster', () => {
      const ref = UI.createVideo('default', {
        src: 'clip.mp4',
        poster: 'thumb.jpg',
        muted: true,
        reference: false,
      });
      const el = ref.getElement();
      expect(el.tagName).toBe('VIDEO');
      expect(ref.getSrc()).toBe('clip.mp4');
      expect(el.getAttribute('poster')).toBe('thumb.jpg');

      el.play = vi.fn(() => Promise.resolve());
      el.pause = vi.fn();
      ref.play();
      ref.pause();
      expect(el.play).toHaveBeenCalledTimes(1);
      expect(el.pause).toHaveBeenCalledTimes(1);

      ref.setSrc('next.mp4');
      expect(ref.getSrc()).toBe('next.mp4');

      const shaped = UI.createVideo('hexagon', { src: 'shaped.mp4', reference: false });
      expect(shaped.getVideoElement().tagName).toBe('VIDEO');
      expect(shaped.getElement().querySelector('svg')).not.toBeNull();
      ref.destroy();
      shaped.destroy();
    });

    it('creates Audio and ShapedAudio with setSrc/setMuted/setVolume', () => {
      const ref = UI.createAudio('default', {
        src: 'track.mp3',
        volume: 0.5,
        reference: false,
      });
      expect(ref.getElement().tagName).toBe('AUDIO');
      expect(ref.getAudioElement().volume).toBe(0.5);
      ref.setMuted(true);
      expect(ref.getAudioElement().muted).toBe(true);
      ref.setSrc('track2.mp3');
      expect(ref.getSrc()).toBe('track2.mp3');

      const shaped = UI.createAudio('pill', { src: 'track.mp3', reference: false });
      expect(shaped.getElement().classList.contains('fw-audio--pill')).toBe(true);
      expect(shaped.getElement().style.borderRadius).toBe('9999px');
      ref.destroy();
      shaped.destroy();
    });

    it('creates Canvas and ShapedCanvas with getContext/clear/setSize', () => {
      const ref = UI.createCanvas('default', {
        width: 200,
        height: 100,
        reference: false,
      });
      const el = ref.getElement();
      expect(el.tagName).toBe('CANVAS');
      expect(el.width).toBe(200);
      expect(el.height).toBe(100);

      const clearRect = vi.fn();
      el.getContext = vi.fn(() => ({ clearRect }));
      expect(ref.getContext('2d')).not.toBeNull();
      ref.clear();
      expect(clearRect).toHaveBeenCalledWith(0, 0, 200, 100);

      ref.setSize(320, 160);
      expect(el.width).toBe(320);
      expect(el.height).toBe(160);

      const shaped = UI.createCanvas('circle', { width: 120, height: 120, reference: false });
      expect(shaped.getCanvasElement().tagName).toBe('CANVAS');
      expect(shaped.getElement().classList.contains('fw-canvas--circle')).toBe(true);
      expect(shaped.getElement().style.borderRadius).toBe('50%');
      ref.destroy();
      shaped.destroy();
    });
  });

  describe('Status (Progress, Meter)', () => {
    it('creates Progress and ShapedProgress with setValue/setMax/getPercent', () => {
      const ref = UI.createProgress('default', { value: 25, max: 100, reference: false });
      expect(ref.getElement().tagName).toBe('PROGRESS');
      expect(ref.getValue()).toBe(25);
      expect(ref.getMax()).toBe(100);
      expect(ref.getPercent()).toBe(25);

      ref.setValue(75);
      expect(ref.getPercent()).toBe(75);
      ref.setValue(null);
      expect(ref.getValue()).toBeNull();

      const shaped = UI.createProgress('pill', { value: 40, max: 80, reference: false });
      const bar = shaped.getElement().querySelector('.fw-progress__bar');
      expect(bar.style.width).toBe('50%');
      shaped.setValue(80);
      expect(bar.style.width).toBe('100%');
      ref.destroy();
      shaped.destroy();
    });

    it('creates Meter and ShapedMeter with setValue/setRange', () => {
      const ref = UI.createMeter('default', {
        min: 0,
        max: 100,
        low: 20,
        high: 80,
        optimum: 90,
        value: 85,
        reference: false,
      });
      expect(ref.getElement().tagName).toBe('METER');
      expect(ref.getValue()).toBe(85);
      ref.setMax(200);
      expect(ref.getMax()).toBe(200);

      const shaped = UI.createMeter('rectangle', {
        min: 0,
        max: 100,
        low: 30,
        high: 70,
        optimum: 80,
        value: 10,
        reference: false,
      });
      const bar = shaped.getElement().querySelector('.fw-meter__bar');
      expect(bar.classList.contains('fw-meter__bar--critical')).toBe(true);
      shaped.setValue(85);
      expect(bar.classList.contains('fw-meter__bar--optimum')).toBe(true);
      ref.destroy();
      shaped.destroy();
    });
  });

  describe('Semantic Landmarks (Nav, Header, Main, Section, Footer)', () => {
    it.each([
      ['Nav', 'NAV'],
      ['Header', 'HEADER'],
      ['Main', 'MAIN'],
      ['Section', 'SECTION'],
      ['Footer', 'FOOTER'],
    ])('creates %s (<%s>) raw and shaped with setContent/append/clear', (name, expectedTag) => {
      const rawRef = UI[`create${name}`]('default', {
        content: `${name} content`,
        ariaLabel: `${name} landmark`,
        reference: false,
      });
      const rawEl = rawRef.getElement();
      expect(rawEl.tagName).toBe(expectedTag);
      expect(rawEl.getAttribute('aria-label')).toBe(`${name} landmark`);
      expect(rawEl.textContent).toBe(`${name} content`);

      const extra = document.createElement('span');
      extra.textContent = ' + extra';
      rawRef.append(extra);
      expect(rawEl.textContent).toContain('+ extra');

      rawRef.clear();
      expect(rawEl.textContent).toBe('');

      const shapedRef = UI[`create${name}`]('rectangle', {
        content: `Shaped ${name}`,
        fill: '#1e293b',
        reference: false,
      });
      expect(shapedRef.getElement().tagName).toBe(expectedTag);
      expect(shapedRef.getElement().style.backgroundColor).toBe('rgb(30, 41, 59)');
      expect(shapedRef.getElement().textContent).toContain(`Shaped ${name}`);

      rawRef.destroy();
      shapedRef.destroy();
    });
  });
});
