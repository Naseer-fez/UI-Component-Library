import { Banner, createSvgElement } from './Banner.js';

class SuccessBanner extends Banner {
  constructor(attributes = {}) {
    super(attributes, 'fw-banner');
    this._variantClass = 'fw-banner--success';
    this._applyClasses();
  }

  getPalette() {
    return {
      light: {
        boxFill: '#a8bd7a',
        boxStroke: '#7ba65b',
        badgeFill: '#456a41',
        badgeStroke: '#223820',
        symbolFill: '#64d18b',
        symbolStroke: '#48b870',
        textColor: '#142613',
        closeColor: '#111111',
      },
      dark: {
        boxFill: '#5d7b5c',
        boxStroke: '#709e69',
        badgeFill: '#3b5739',
        badgeStroke: '#1c2b1b',
        symbolFill: '#64d18b',
        symbolStroke: '#48b870',
        textColor: '#f8fafc',
        closeColor: '#ffffff',
      },
    };
  }

  renderSymbol(symbolGroup, palette) {
    symbolGroup.appendChild(
      createSvgElement('path', {
        d: 'M 86 67 L 99 84 L 138 36 L 143 34 L 101 90 C 99 92 96 92 94 89 L 81 71 Z',
        fill: palette.symbolFill,
        stroke: palette.symbolStroke,
        'stroke-width': '1.5',
        'stroke-linejoin': 'round',
      })
    );
  }
}

class FailureBanner extends Banner {
  constructor(attributes = {}) {
    super(attributes, 'fw-banner');
    this._variantClass = 'fw-banner--failure';
    this._applyClasses();
  }

  getAriaRole() {
    return 'alert';
  }

  getPalette() {
    return {
      light: {
        boxFill: '#fde8e8',
        boxStroke: '#c27b7b',
        badgeFill: '#9d5555',
        badgeStroke: '#4a2121',
        symbolFill: '#f2e8e8',
        symbolStroke: '#9b4343',
        textColor: '#2a1212',
        closeColor: '#111111',
      },
      dark: {
        boxFill: '#8b555a',
        boxStroke: '#b26c72',
        badgeFill: '#a46461',
        badgeStroke: '#432121',
        symbolFill: '#f1efef',
        symbolStroke: '#8d3e3e',
        textColor: '#f8fafc',
        closeColor: '#ffffff',
      },
    };
  }

  renderSymbol(symbolGroup, palette) {
    symbolGroup.appendChild(
      createSvgElement('path', {
        d: 'M 104 50 L 128 80 L 80 80 Z',
        fill: palette.symbolFill,
        stroke: palette.symbolStroke,
        'stroke-width': '2',
        'stroke-linejoin': 'round',
      })
    );
    symbolGroup.appendChild(
      createSvgElement('path', {
        d: 'M 104 59 L 104 71',
        stroke: '#111111',
        'stroke-width': '2.5',
        'stroke-linecap': 'round',
      })
    );
    symbolGroup.appendChild(
      createSvgElement('circle', {
        cx: '104',
        cy: '75.5',
        r: '1.5',
        fill: '#111111',
      })
    );
  }
}

class PendingBanner extends Banner {
  constructor(attributes = {}) {
    super(attributes, 'fw-banner');
    this._variantClass = 'fw-banner--pending';
    this._applyClasses();
  }

  getPalette() {
    return {
      light: {
        boxFill: '#6a90cf',
        boxStroke: '#3870e0',
        badgeFill: '#4783a4',
        badgeStroke: '#1f3e52',
        symbolFill: '#5d65c8',
        symbolStroke: '#4f57b8',
        textColor: '#0f172a',
        closeColor: '#111111',
      },
      dark: {
        boxFill: '#5277a9',
        boxStroke: '#3870e0',
        badgeFill: '#3b738f',
        badgeStroke: '#19313e',
        symbolFill: '#5d65c8',
        symbolStroke: '#4f57b8',
        textColor: '#f8fafc',
        closeColor: '#ffffff',
      },
    };
  }

  renderSymbol(symbolGroup, palette) {
    symbolGroup.appendChild(
      createSvgElement('path', {
        d: 'M 102 44 L 102 68 L 132 72',
        fill: 'none',
        stroke: palette.symbolStroke,
        'stroke-width': '6',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
    );
  }
}

class PauseBanner extends Banner {
  constructor(attributes = {}) {
    super(attributes, 'fw-banner');
    this._variantClass = 'fw-banner--pause';
    this._applyClasses();
  }

  getPalette() {
    return {
      light: {
        boxFill: '#d9da7a',
        boxStroke: '#edc932',
        badgeFill: '#a89f43',
        badgeStroke: '#4c471b',
        symbolFill: '#eab928',
        symbolStroke: '#d9a416',
        textColor: '#1f1d0b',
        closeColor: '#111111',
      },
      dark: {
        boxFill: '#8b7f41',
        boxStroke: '#dfb622',
        badgeFill: '#9e9742',
        badgeStroke: '#403c17',
        symbolFill: '#eab928',
        symbolStroke: '#d9a416',
        textColor: '#f8fafc',
        closeColor: '#ffffff',
      },
    };
  }

  renderSymbol(symbolGroup, palette) {
    symbolGroup.appendChild(
      createSvgElement('rect', {
        x: '89',
        y: '24',
        width: '10',
        height: '92',
        rx: '3',
        fill: palette.symbolFill,
        stroke: palette.symbolStroke,
        'stroke-width': '1.5',
        opacity: '0.9',
      })
    );
    symbolGroup.appendChild(
      createSvgElement('rect', {
        x: '112',
        y: '24',
        width: '10',
        height: '92',
        rx: '3',
        fill: palette.symbolFill,
        stroke: palette.symbolStroke,
        'stroke-width': '1.5',
        opacity: '0.9',
      })
    );
  }
}

export { SuccessBanner, FailureBanner, PendingBanner, PauseBanner };
