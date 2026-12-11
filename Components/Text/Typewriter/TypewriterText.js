import { Text, prefersReducedMotion } from '../Text.js';

/**
 * Typewriter Text variant supporting:
 * - `mode: 'typing'` (default): JS character-by-character textContent reveal + blinking caret (multi-line safe, zero layout-property CSS animation)
 * - `mode: 'clip'`: CSS `clip-path: inset()` `steps()` reveal + blinking caret
 */
class TypewriterText extends Text {
  /**
   * @param {object} [attributes={}]
   */
  constructor(attributes = {}) {
    super(attributes, 'fw-text');
    this._variantClass = 'fw-text--typewriter';
    this._typeTimer = null;
    this._delayTimer = null;
    this._applyClasses();
  }

  _clearTypewriterTimers() {
    if (this._typeTimer !== null) {
      clearInterval(this._typeTimer);
      this._timers.delete(this._typeTimer);
      this._typeTimer = null;
    }
    if (this._delayTimer !== null) {
      clearTimeout(this._delayTimer);
      this._timers.delete(this._delayTimer);
      this._delayTimer = null;
    }
  }

  /** @override */
  processBehaviour(override) {
    super.processBehaviour(override);
    this._startTypewriter();
  }

  _startTypewriter() {
    this._clearTypewriterTimers();
    this._stateClasses.delete('fw-text--typewriter-caret');
    this._stateClasses.delete('fw-text--typewriter-clip');

    if (this._destroyed) return;

    const b = this._behaviour;
    const fullText = this._rawText ?? '';
    const reduced = prefersReducedMotion(b.reducedMotion);
    const showCursor = b.cursor !== false;

    if (reduced || fullText.length === 0) {
      this.element.textContent = fullText;
      this._applyClasses();
      return;
    }

    if (showCursor) {
      this._stateClasses.add('fw-text--typewriter-caret');
    }

    const mode = b.mode === 'clip' ? 'clip' : 'typing';
    const speed = Number.isFinite(b.speed) && b.speed > 0 ? b.speed : 45;
    const delay = Number.isFinite(b.delay) && b.delay >= 0 ? b.delay : 0;

    if (mode === 'clip') {
      this.element.textContent = fullText;
      const durationMs = Math.max(200, fullText.length * speed);
      this.element.style.setProperty('--fw-text-clip-duration', `${durationMs}ms`);
      this.element.style.setProperty('--fw-text-clip-steps', String(Math.max(1, fullText.length)));
      this._stateClasses.add('fw-text--typewriter-clip');
      this._applyClasses();
      return;
    }

    // Default: JS character-by-character textContent reveal
    this.element.textContent = '';
    this._applyClasses();

    const beginTyping = () => {
      if (this._destroyed) return;
      let index = 0;
      this._typeTimer = setInterval(() => {
        if (this._destroyed) {
          this._clearTypewriterTimers();
          return;
        }
        index += 1;
        this.element.textContent = fullText.slice(0, index);
        if (index >= fullText.length) {
          this._clearTypewriterTimers();
          if (b.loop === true) {
            const pause = Number.isFinite(b.loopDelay) && b.loopDelay >= 0 ? b.loopDelay : 1200;
            this._delayTimer = setTimeout(() => this._startTypewriter(), pause);
            this._timers.add(this._delayTimer);
          }
        }
      }, speed);
      this._timers.add(this._typeTimer);
    };

    if (delay > 0) {
      this._delayTimer = setTimeout(beginTyping, delay);
      this._timers.add(this._delayTimer);
    } else {
      beginTyping();
    }
  }

  /** @override */
  setText(text) {
    super.setText(text);
    this._startTypewriter();
  }

  /** @override */
  destroy() {
    this._clearTypewriterTimers();
    super.destroy();
  }
}

export { TypewriterText };
