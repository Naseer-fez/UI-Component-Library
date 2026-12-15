import { BaseComponent } from '../Core/BaseComponent.js';
import { ErrorHandler } from '../Core/ErrorHandler.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const VALID_THEMES = new Set(['light', 'dark']);

/**
 * Extensible animation preset map.
 * New animations (e.g. 'fade', 'slide') can be registered here or via CSS classes.
 */
const BANNER_ANIMATIONS = {
  pop: 'fw-banner--anim-pop',
  none: null,
};

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== undefined && value !== null) {
      el.setAttribute(key, String(value));
    }
  }
  return el;
}

/**
 * Raw Banner parent class extending BaseComponent.
 * Owns shared organic banner geometry, theme switching (light/dark),
 * nested content/Text/HTML rendering, hover/press states, extensible
 * entrance/exit animations, and close-button dismissal.
 */
class Banner extends BaseComponent {
  constructor(attributes = {}, baseClass = 'fw-banner') {
    super(attributes, baseClass, 'div');

    this._theme = 'light';
    this._animation = 'pop';
    this._closable = true;
    this._interactive = true;
    this._disabled = false;
    this._isClosed = false;
    this._childRefs = [];

    this._surfaceEl = null;
    this._svgEl = null;
    this._contentEl = null;
    this._closeBtn = null;

    this._variantClass = 'fw-banner--default';
    this._buildStructure();
    this._bindInteractions();
  }

  _buildStructure() {
    this._surfaceEl = document.createElement('div');
    this._surfaceEl.className = 'fw-banner__surface';

    this._svgEl = createSvgElement('svg', {
      class: 'fw-banner__svg',
      viewBox: '0 0 415 175',
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
    });

    this._contentEl = document.createElement('div');
    this._contentEl.className = 'fw-banner__content';

    this._closeBtn = document.createElement('button');
    this._closeBtn.type = 'button';
    this._closeBtn.className = 'fw-banner__close';
    this._closeBtn.setAttribute('aria-label', 'Close banner');

    const closeSvg = createSvgElement('svg', {
      width: '12',
      height: '12',
      viewBox: '0 0 12 12',
      fill: 'none',
      'aria-hidden': 'true',
    });
    closeSvg.appendChild(
      createSvgElement('path', {
        d: 'M2 2L10 10M10 2L2 10',
        stroke: 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round',
      })
    );
    this._closeBtn.appendChild(closeSvg);

    this._surfaceEl.appendChild(this._svgEl);
    this._surfaceEl.appendChild(this._contentEl);
    this._surfaceEl.appendChild(this._closeBtn);
    this.element.appendChild(this._surfaceEl);
  }

  _bindInteractions() {
    this._addManagedListener(this.element, 'pointerdown', () => {
      if (this._disabled || !this._interactive) return;
      this._stateClasses.add('fw-banner--pressed');
      this._applyClasses();
    });

    const clearPressed = () => {
      if (this._stateClasses.has('fw-banner--pressed')) {
        this._stateClasses.delete('fw-banner--pressed');
        this._applyClasses();
      }
    };

    this._addManagedListener(this.element, 'pointerup', clearPressed);
    this._addManagedListener(this.element, 'pointerleave', clearPressed);
    this._addManagedListener(this.element, 'pointercancel', clearPressed);

    this._addManagedListener(this._closeBtn, 'click', (event) => {
      event.stopPropagation();
      if (this._disabled) return;
      this.close();
    });
  }

  /**
   * Subclasses override to return { light: {...}, dark: {...} } palette tokens.
   */
  getPalette() {
    return {
      light: {
        boxFill: '#f1f5f9',
        boxStroke: '#64748b',
        badgeFill: '#cbd5e1',
        badgeStroke: '#334155',
        symbolFill: '#334155',
        symbolStroke: '#334155',
        textColor: '#1e293b',
        closeColor: '#1e293b',
      },
      dark: {
        boxFill: '#334155',
        boxStroke: '#94a3b8',
        badgeFill: '#1e293b',
        badgeStroke: '#cbd5e1',
        symbolFill: '#f8fafc',
        symbolStroke: '#f8fafc',
        textColor: '#f8fafc',
        closeColor: '#ffffff',
      },
    };
  }

  /**
   * Subclasses override to render their specific symbol inside the oval badge.
   * @param {SVGElement} _symbolGroup
   * @param {object} _palette
   */
  renderSymbol(_symbolGroup, _palette) {}

  validateAndRender() {
    const { theme, animation } = this.attributes;
    if (theme !== undefined && !VALID_THEMES.has(theme)) {
      return ErrorHandler.fail('Banner', `Invalid theme "${theme}". Expected "light" or "dark".`);
    }
    if (
      animation !== undefined &&
      typeof animation === 'string' &&
      !(animation in BANNER_ANIMATIONS)
    ) {
      return ErrorHandler.fail(
        'Banner',
        `Unknown animation "${animation}". Available: ${Object.keys(BANNER_ANIMATIONS).join(', ')}.`
      );
    }
    this.render();
    return null;
  }

  render() {
    this._theme = VALID_THEMES.has(this.attributes.theme) ? this.attributes.theme : 'light';
    this.element.setAttribute('data-theme', this._theme);
    this.element.setAttribute('role', this.getAriaRole());

    this._closable = this.attributes.closable !== false;
    this._interactive = this.attributes.interactive !== false;
    this._disabled = Boolean(this.attributes.disabled);

    const animAttr = this.attributes.animation ?? this.attributes.behaviour?.animation ?? 'pop';
    this._animation = typeof animAttr === 'string' && animAttr in BANNER_ANIMATIONS ? animAttr : 'pop';

    this._applyStateClasses();
    this._applyDimensions();
    this._renderSvg();
    this._renderContent();
    this._closeBtn.style.display = this._closable ? 'inline-flex' : 'none';
  }

  getAriaRole() {
    return 'status';
  }

  _applyStateClasses() {
    this._stateClasses.clear();
    if (this._interactive) this._stateClasses.add('fw-banner--interactive');
    if (this._disabled) this._stateClasses.add('fw-banner--disabled');

    const animClass = BANNER_ANIMATIONS[this._animation];
    if (animClass) this._stateClasses.add(animClass);

    this._applyClasses();
  }

  _applyDimensions() {
    const dims = this.attributes.dimensions;
    if (!dims || typeof dims !== 'object') return;
    if (dims.width !== undefined) {
      const w = typeof dims.width === 'number' ? `${dims.width}px` : String(dims.width);
      this.element.style.setProperty('--fw-banner-width', w);
    }
    if (dims.height !== undefined) {
      const h = typeof dims.height === 'number' ? `${dims.height}px` : String(dims.height);
      this.element.style.setProperty('--fw-banner-height', h);
    }
  }

  _renderSvg() {
    const palette = this.getPalette()[this._theme] || this.getPalette().light;
    this.element.style.setProperty('--fw-banner-text-color', palette.textColor);
    this.element.style.setProperty('--fw-banner-close-color', palette.closeColor);

    this._svgEl.replaceChildren();

    // Organic wavy banner box (matching Figma Box ~363x106 inside 415x175)
    const boxPath =
      'M 56 32 C 140 24, 260 22, 368 30 C 378 31, 384 37, 386 47 L 390 128 C 390 135, 384 140, 376 138 C 275 118, 150 118, 34 132 C 26 133, 22 128, 25 120 L 50 40 C 51 35, 53 33, 56 32 Z';

    this._svgEl.appendChild(
      createSvgElement('path', {
        d: boxPath,
        fill: palette.boxFill,
        stroke: palette.boxStroke,
        'stroke-width': '4',
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      })
    );

    // Inner message box outline (matching Figma Messge box)
    const msgBoxPath =
      'M 160 44 C 228 42, 302 44, 362 52 L 365 112 C 304 102, 226 100, 156 106 Z';

    this._svgEl.appendChild(
      createSvgElement('path', {
        d: msgBoxPath,
        fill: 'none',
        stroke: '#111111',
        'stroke-width': '2',
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      })
    );

    // Left oval badge
    const symbolGroup = createSvgElement('g', { class: 'fw-banner__symbol' });
    symbolGroup.appendChild(
      createSvgElement('ellipse', {
        cx: '104',
        cy: '68',
        rx: '37',
        ry: '23',
        fill: palette.badgeFill,
        stroke: palette.badgeStroke,
        'stroke-width': '2.5',
      })
    );

    this.renderSymbol(symbolGroup, palette);
    this._svgEl.appendChild(symbolGroup);
  }

  _clearChildRefs() {
    for (const ref of this._childRefs) {
      if (ref && typeof ref.destroy === 'function') {
        ref.destroy();
      }
    }
    this._childRefs = [];
  }

  _renderContent() {
    this._clearChildRefs();
    this._contentEl.replaceChildren();

    const raw = this.attributes.content !== undefined ? this.attributes.content : this.attributes.text;
    if (raw === undefined || raw === null) return;

    const items = Array.isArray(raw) ? raw : [raw];
    for (const item of items) {
      this._appendContentItem(item);
    }
  }

  _appendContentItem(item) {
    if (item === null || item === undefined) return;

    if (typeof item === 'string' || typeof item === 'number') {
      const span = document.createElement('span');
      span.textContent = String(item);
      this._contentEl.appendChild(span);
      return;
    }

    // Native DOM node
    if (typeof Node !== 'undefined' && item instanceof Node) {
      this._contentEl.appendChild(item);
      return;
    }

    // ComponentReference facade
    if (typeof item === 'object' && typeof item.getElement === 'function') {
      const el = item.getElement();
      if (el) this._contentEl.appendChild(el);
      this._childRefs.push(item);
      return;
    }

    // Framework component config (defaults to Text)
    if (typeof item === 'object') {
      const componentType = item.component || 'text';
      const variant = item.variant || 'default';
      const childRef = this.createChild(componentType, variant, item);
      if (childRef && typeof childRef.getElement === 'function') {
        this._contentEl.appendChild(childRef.getElement());
        this._childRefs.push(childRef);
      }
    }
  }

  setTheme(theme) {
    if (!VALID_THEMES.has(theme)) return this;
    this.attributes.theme = theme;
    this._theme = theme;
    this.element.setAttribute('data-theme', theme);
    this._renderSvg();
    return this;
  }

  getTheme() {
    return this._theme;
  }

  setContent(content) {
    this.attributes.content = content;
    this._renderContent();
    return this;
  }

  setAnimation(animation) {
    if (!(animation in BANNER_ANIMATIONS)) return this;
    this.attributes.animation = animation;
    this._animation = animation;
    this._applyStateClasses();
    return this;
  }

  close() {
    if (this._isClosed) return;
    this._isClosed = true;

    const onClose = this.attributes.onClose || this.attributes.events?.close;
    if (typeof onClose === 'function') {
      onClose(this.getReference());
    }

    this.element.dispatchEvent(new CustomEvent('fw:close', { bubbles: true }));

    if (this._animation === 'none') {
      this.destroy();
      return;
    }

    this._stateClasses.add('fw-banner--closing');
    this._applyClasses();

    const timerId = setTimeout(() => {
      this._timers.delete(timerId);
      this.destroy();
    }, 180);
    this._timers.add(timerId);
  }

  destroy() {
    this._clearChildRefs();
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    super.destroy();
  }

  getReference() {
    return {
      ...super.getReference(),
      setTheme: (theme) => this.setTheme(theme),
      getTheme: () => this.getTheme(),
      setContent: (content) => this.setContent(content),
      setAnimation: (animation) => this.setAnimation(animation),
      close: () => this.close(),
    };
  }
}

export { Banner, BANNER_ANIMATIONS, createSvgElement };
