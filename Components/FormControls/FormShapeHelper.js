import {
  validateShapeHostAttributes,
  resolveShapeHostSize,
  mountShapeOnHost,
} from '../Core/ShapeHost.js';

/**
 * Shared shape-host lifecycle helpers for FormControls (ShapedTextarea, ShapedSelect,
 * ShapedCheckbox, ShapedRadio) so shape mounting, ResizeObserver, surface rendering,
 * and live setters are never duplicated.
 */

function initShapeHost(host, shapeName, classPrefix, source) {
  host._allowedShapes = host._allowedShapes ?? '*';
  const explicitShape = typeof shapeName === 'string' ? shapeName.trim().toLowerCase() : '';
  const attrShape =
    typeof host.attributes?.shape?.type === 'string'
      ? host.attributes.shape.type.trim().toLowerCase()
      : '';
  host._requestedShapeName = explicitShape || attrShape || 'rectangle';
  host._shape = null;
  host._shapeInitError = null;
  host._resizeObserver = null;
  host._rafId = null;
  host._interactionState = host._interactionState || 'default';
  host._shapeClassPrefix = classPrefix;
  host._shapeSource = source;

  mountShapeOnHost(host, host._requestedShapeName, { source, classPrefix });
  setupShapeResizeObserver(host);
}

function validateAndRenderShapeHost(host, baseValidate) {
  if (host._typeError) return host._typeError;
  if (host._shapeInitError) return host._shapeInitError;

  const validationErr = validateShapeHostAttributes(host.attributes, host._shapeSource);
  if (validationErr) return validationErr;

  if (typeof baseValidate === 'function') {
    const baseErr = baseValidate();
    if (baseErr) return baseErr;
  }

  host.processDimensions();
  processHostShape(host);
  processHostFill(host);
  processHostStroke(host);
  processHostShadow(host);
  host.render();

  if (typeof requestAnimationFrame === 'function') {
    host._rafId = requestAnimationFrame(() => {
      if (!host._destroyed) {
        host._lastSurfaceW = null;
        renderShapeHostSurface(host, host._shapeSizeDefaults);
      }
    });
  }
  return null;
}

function processHostShape(host, override) {
  const incoming = override !== undefined ? override : host.attributes.shape;
  if (!incoming) return;

  if (typeof incoming === 'string') {
    mountShapeOnHost(host, incoming, {
      source: `${host._shapeSource}.setShape`,
      classPrefix: host._shapeClassPrefix,
    });
    host._shape?.processStroke(host._rawStroke ?? host.attributes.stroke);
    host._lastSurfaceW = null;
    return;
  }

  if (typeof incoming === 'object') {
    const { type: shapeType, ...restShape } = incoming;
    if (Object.keys(restShape).length > 0) {
      host._rawShape = { ...(host._rawShape || {}), ...restShape };
    }
    if (typeof shapeType === 'string' && shapeType.trim()) {
      const nextType = shapeType.trim().toLowerCase();
      if (!host._shape || host._shape.constructor.shapeName !== nextType) {
        if (
          mountShapeOnHost(host, nextType, {
            source: `${host._shapeSource}.setShape`,
            classPrefix: host._shapeClassPrefix,
          })
        ) {
          host._shape.processStroke(host._rawStroke ?? host.attributes.stroke);
        }
      }
    }
    if (host._shape) host._shape.processShape(restShape);
  }
  host._lastSurfaceW = null;
}

function processHostFill(host, override) {
  const incoming = override !== undefined ? override : host.attributes.fill;
  if (host._shape) host._shape.processFill(incoming);
  host._lastSurfaceW = null;
}

function processHostStroke(host, override) {
  const normalizeRaw = (v) =>
    typeof v?.toConfig === 'function'
      ? v.toConfig()
      : typeof v === 'string'
        ? { type: v.trim().toLowerCase() }
        : v;
  const incoming = override !== undefined ? override : host.attributes.stroke;
  if (override !== undefined) {
    host._rawStroke = { ...(host._rawStroke || {}), ...(normalizeRaw(incoming) || {}) };
  } else if (host.attributes.stroke) {
    host._rawStroke = { ...normalizeRaw(host.attributes.stroke) };
  }
  if (host._shape) {
    if (!incoming && !host._rawStroke) {
      host._shape.processStroke({ colors: 'transparent', widths: 0 });
    } else {
      host._shape.processStroke(incoming);
    }
  }
  host._lastSurfaceW = null;
}

function processHostShadow(host, override) {
  const incoming = override !== undefined ? override : host.attributes.shadow;
  if (host._shape) host._shape.processShadow(incoming);
  host._lastSurfaceW = null;
}

function renderShapeHostSurface(host, sizeDefaults = {}) {
  if (!host._shape || !host._contentWrap || host._isRenderingSurface) return;
  host._isRenderingSurface = true;
  try {
    host.element.style.maxWidth = '100%';
    host.element.style.boxSizing = 'border-box';

    const padTop = parseFloat(host._contentWrap.style.paddingTop) || 0;
    const padRight = parseFloat(host._contentWrap.style.paddingRight) || 0;
    const padBottom = parseFloat(host._contentWrap.style.paddingBottom) || 0;
    const padLeft = parseFloat(host._contentWrap.style.paddingLeft) || 0;

    const isAutoW = host._dimensions.width === 'auto';
    const isAutoH = host._dimensions.height === 'auto';
    let measuredContent;
    let didResetFitText = false;

    const csPre = typeof getComputedStyle === 'function' ? getComputedStyle(host.element) : null;
    const borderX = csPre
      ? (parseFloat(csPre.borderLeftWidth) || 0) + (parseFloat(csPre.borderRightWidth) || 0)
      : 0;
    const borderY = csPre
      ? (parseFloat(csPre.borderTopWidth) || 0) + (parseFloat(csPre.borderBottomWidth) || 0)
      : 0;

    if (typeof host._measureShapeContent === 'function') {
      const customMeasured = host._measureShapeContent(sizeDefaults) || { width: 0, height: 0 };
      measuredContent = {
        width: Math.max(0, Number(customMeasured.width) || 0) + (isAutoW ? borderX : 0),
        height: Math.max(0, Number(customMeasured.height) || 0) + (isAutoH ? borderY : 0),
      };
    } else {
      if (isAutoW) {
        host.element.style.width = '';
        host._contentWrap.style.width = '';
        const textNodes = host._contentWrap.querySelectorAll
          ? host._contentWrap.querySelectorAll('[data-fw-fit-applied="1"], [data-fw-fit-font="1"]')
          : [];
        for (const tn of textNodes) {
          didResetFitText = true;
          tn.style.maxWidth = '';
          if (isAutoH) tn.style.maxHeight = '';
          if (tn.dataset?.fwFitFont === '1') {
            tn.style.fontSize = tn.dataset.fwBaseFont || '';
          }
        }
      }
      if (isAutoH) {
        host.element.style.height = '';
        host._contentWrap.style.height = '';
      }

      const rect = host._contentWrap.getBoundingClientRect?.() || { width: 0, height: 0 };
      const rawW = Math.max(rect.width || 0, host._contentWrap.scrollWidth || 0);
      const rawH = Math.max(rect.height || 0, host._contentWrap.scrollHeight || 0);
      measuredContent = {
        width: Math.max(0, rawW - padLeft - padRight) + (isAutoW ? borderX : 0),
        height: Math.max(0, rawH - padTop - padBottom) + (isAutoH ? borderY : 0),
      };
    }

    let { w, h } = resolveShapeHostSize({
      element: host.element,
      shape: host._shape,
      dimensions: host._dimensions,
      measuredContent,
      minWidth: sizeDefaults.minWidth ?? 44,
      minHeight: sizeDefaults.minHeight ?? 36,
      baseAutoWidth: sizeDefaults.baseAutoWidth ?? 220,
      baseAutoHeight: sizeDefaults.baseAutoHeight ?? 44,
      padX: sizeDefaults.padX ?? 28,
      padY: sizeDefaults.padY ?? 16,
    });

    let clampedToParent = false;
    if (
      (isAutoW || typeof host._dimensions.width === 'number') &&
      host.element.parentElement
    ) {
      const parent = host.element.parentElement;
      const parentRect = parent.getBoundingClientRect?.();
      if (parentRect && parentRect.width > 0) {
        const pcs = typeof getComputedStyle === 'function' ? getComputedStyle(parent) : null;
        const pPadL = pcs ? parseFloat(pcs.paddingLeft) || 0 : 0;
        const pPadR = pcs ? parseFloat(pcs.paddingRight) || 0 : 0;
        const availW = Math.floor(parentRect.width - pPadL - pPadR);
        if (availW > 0 && w > availW) {
          w = Math.max(sizeDefaults.minWidth ?? 44, Math.min(w, availW));
          clampedToParent = true;
          host.element.style.width = `${w}px`;
          if (host._shape.getAspectPolicy?.() === '1:1') {
            h = w;
            host.element.style.height = `${h}px`;
          }
        }
      }
    }

    const safe =
      host._useShapeSafePadding === false
        ? { top: 0, right: 0, bottom: 0, left: 0 }
        : host._shape.getSafePadding(w, h);

    const innerW = Math.max(1, w - safe.left - safe.right - borderX);
    const innerH = Math.max(1, h - safe.top - safe.bottom - borderY);
    const innerMax = {
      maxWidth: host._dimensions.width !== 'auto' || clampedToParent ? innerW : Infinity,
      maxHeight: host._dimensions.height !== 'auto' ? innerH : Infinity,
    };

    if (
      host._lastSurfaceW === w &&
      host._lastSurfaceH === h &&
      host._lastSurfaceState === host._interactionState
    ) {
      if (host._contentWrap !== host.element) {
        host._contentWrap.style.width = '100%';
        host._contentWrap.style.height = '100%';
      }
      if (didResetFitText && typeof host.fitTextContent === 'function') {
        host.fitTextContent(innerMax, { container: host._contentWrap });
      }
      return;
    }
    host._lastSurfaceW = w;
    host._lastSurfaceH = h;
    host._lastSurfaceState = host._interactionState;

    host._contentWrap.style.padding = `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px`;
    if (host._contentWrap !== host.element) {
      host._contentWrap.style.width = '100%';
      host._contentWrap.style.height = '100%';
    }
    host._contentWrap.style.boxSizing = 'border-box';

    if (host.attributes?.fitToContainer) {
      const minFs = Number.isFinite(host.attributes.minFontSize) ? host.attributes.minFontSize : 10;
      const baseFs = parseFloat(host._typography?.fontSize) || 14;
      const scaledFs = Math.max(minFs, Math.min(baseFs, Math.round(innerH * 0.48)));
      if (host._fieldEl) host._fieldEl.style.fontSize = `${scaledFs}px`;
      if (host._selectEl) host._selectEl.style.fontSize = `${scaledFs}px`;
    }

    if (typeof host.fitTextContent === 'function') {
      host.fitTextContent(innerMax, { container: host._contentWrap });
    }
    host._shape.render(w, h, host._interactionState);
    host._afterShapeSurfaceRender?.(w, h);
  } finally {
    host._isRenderingSurface = false;
  }
}

function setupShapeResizeObserver(host) {
  if (typeof ResizeObserver === 'undefined') return;
  host._resizeRafId = null;
  host._lastObservedSize = null;
  host._resizeObserver = new ResizeObserver(() => {
    if (host._destroyed || !host.element?.isConnected) return;
    const w = host.element.clientWidth || 0;
    const h = host.element.clientHeight || 0;
    const pw = host.element.parentElement?.clientWidth || 0;
    if (
      host._lastObservedSize &&
      Math.abs(host._lastObservedSize.w - w) < 0.5 &&
      Math.abs(host._lastObservedSize.h - h) < 0.5 &&
      Math.abs(host._lastObservedSize.pw - pw) < 0.5
    ) {
      return;
    }
    host._lastObservedSize = { w, h, pw };
    if (host._resizeRafId !== null) return;
    if (typeof requestAnimationFrame === 'function') {
      host._resizeRafId = requestAnimationFrame(() => {
        host._resizeRafId = null;
        if (!host._destroyed && host.element?.isConnected) {
          renderShapeHostSurface(host, host._shapeSizeDefaults);
        }
      });
    } else {
      renderShapeHostSurface(host, host._shapeSizeDefaults);
    }
  });
  host._resizeObserver.observe(host.element);
  if (host.element.parentElement) {
    host._resizeObserver.observe(host.element.parentElement);
  }
}

function destroyShapeHost(host) {
  if (host._rafId && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(host._rafId);
    host._rafId = null;
  }
  if (host._resizeRafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(host._resizeRafId);
    host._resizeRafId = null;
  }
  if (host._resizeObserver) {
    host._resizeObserver.disconnect();
    host._resizeObserver = null;
  }
  if (host._shape) {
    host._shape.destroy();
    host._shape = null;
  }
}

function getShapeHostReference(host) {
  return {
    setShape: (shape) => {
      processHostShape(host, shape);
      renderShapeHostSurface(host, host._shapeSizeDefaults);
    },
    setFill: (fill) => {
      processHostFill(host, fill);
      renderShapeHostSurface(host, host._shapeSizeDefaults);
    },
    setStroke: (stroke) => {
      processHostStroke(host, stroke);
      renderShapeHostSurface(host, host._shapeSizeDefaults);
    },
    setShadow: (shadow) => {
      processHostShadow(host, shadow);
      renderShapeHostSurface(host, host._shapeSizeDefaults);
    },
    setDimensions: (dims) => {
      host.processDimensions(dims);
      renderShapeHostSurface(host, host._shapeSizeDefaults);
    },
  };
}

export {
  initShapeHost,
  validateAndRenderShapeHost,
  processHostShape,
  processHostFill,
  processHostStroke,
  processHostShadow,
  renderShapeHostSurface,
  destroyShapeHost,
  getShapeHostReference,
};
