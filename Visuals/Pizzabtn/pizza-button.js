(function (global) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let uidCounter = 0;

  function el(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    return node;
  }

  function pointAlong(from, to, dist) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const t = Math.min(dist / len, 0.45);
    return { x: from.x + dx * t, y: from.y + dy * t };
  }

  function buildGeometry(w, h, cornerRadius) {
    const topY = h * 0.18;
    const L = { x: 0, y: topY };
    const R = { x: w, y: topY };
    const B = { x: w / 2, y: h };
    const C = { x: w / 2, y: -topY }; // Quadratic control point so apex hits y = 0

    const r = Math.max(0, Math.min(cornerRadius || 0, w * 0.22, h * 0.22));

    if (r === 0) {
      const fillPath = `M ${L.x} ${L.y} Q ${C.x} ${C.y} ${R.x} ${R.y} L ${B.x} ${B.y} Z`;
      const leftEdge = `M ${B.x} ${B.y} L ${L.x} ${L.y}`;
      const centerTopArc = `M ${L.x} ${L.y} Q ${C.x} ${C.y} ${R.x} ${R.y}`;
      const rightEdge = `M ${R.x} ${R.y} L ${B.x} ${B.y}`;
      return { fillPath, leftEdge, centerTopArc, rightEdge };
    }

    const L_in = pointAlong(L, B, r);
    const L_out = pointAlong(L, C, r);
    const R_in = pointAlong(R, C, r);
    const R_out = pointAlong(R, B, r);
    const B_in = pointAlong(B, R, r);
    const B_out = pointAlong(B, L, r);

    const fillPath = [
      `M ${L_in.x} ${L_in.y}`,
      `Q ${L.x} ${L.y} ${L_out.x} ${L_out.y}`,
      `Q ${C.x} ${C.y} ${R_in.x} ${R_in.y}`,
      `Q ${R.x} ${R.y} ${R_out.x} ${R_out.y}`,
      `L ${B_in.x} ${B_in.y}`,
      `Q ${B.x} ${B.y} ${B_out.x} ${B_out.y}`,
      'Z',
    ].join(' ');

    const leftEdge = `M ${B_out.x} ${B_out.y} L ${L_in.x} ${L_in.y}`;
    const centerTopArc = [
      `M ${L_in.x} ${L_in.y}`,
      `Q ${L.x} ${L.y} ${L_out.x} ${L_out.y}`,
      `Q ${C.x} ${C.y} ${R_in.x} ${R_in.y}`,
      `Q ${R.x} ${R.y} ${R_out.x} ${R_out.y}`,
    ].join(' ');
    const rightEdge = `M ${R_out.x} ${R_out.y} L ${B_in.x} ${B_in.y}`;

    return { fillPath, leftEdge, centerTopArc, rightEdge };
  }

  function getDefaultBorderColor() {
    const isDark =
      document.documentElement.dataset.theme === 'dark' ||
      document.body.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    return isDark ? '#ffffff' : '#111111';
  }

  function createPizzaButton(options = {}) {
    const {
      text = 'Button',
      width = 'auto',
      height = 'auto',
      cornerRadius = 10,
      borderColors,
      borderWidths = [2, 2, 2],
      fill = '#2563eb',
      shadow = '',
      angle = 0,
      rotateText = false,
      glass = false,
      className = '',
      disabled = false,
      onClick,
    } = options;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pizza-btn ${className}`.trim();
    btn.disabled = Boolean(disabled);
    if (typeof onClick === 'function') {
      btn.addEventListener('click', onClick);
    }

    const label = document.createElement('span');
    label.className = 'pizza-btn__label';
    label.textContent = text;

    const svg = el('svg', { class: 'pizza-btn__svg' });
    Object.assign(svg.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
    });

    let glassEl = null;
    if (glass) {
      glassEl = document.createElement('span');
      Object.assign(glassEl.style, {
        position: 'absolute',
        inset: '0',
        pointerEvents: 'none',
        backdropFilter: 'blur(12px) saturate(160%)',
        webkitBackdropFilter: 'blur(12px) saturate(160%)',
      });
      btn.appendChild(glassEl);
    }

    btn.appendChild(svg);
    btn.appendChild(label);

    const defaultBorder = getDefaultBorderColor();
    const colors = Array.isArray(borderColors)
      ? [
          borderColors[0] ?? defaultBorder,
          borderColors[1] ?? defaultBorder,
          borderColors[2] ?? defaultBorder,
        ]
      : [defaultBorder, defaultBorder, defaultBorder];

    const widths = Array.isArray(borderWidths)
      ? [borderWidths[0] ?? 2, borderWidths[1] ?? 2, borderWidths[2] ?? 2]
      : [2, 2, 2];

    const pad = 28; // viewBox margin so outer shadows/glows are not clipped
    const gradId = `pizza-grad-${++uidCounter}`;

    function render() {
      const autoW = Math.max(120, label.offsetWidth + 48);
      const autoH = Math.max(56, label.offsetHeight + 34);
      const w = width === 'auto' ? autoW : Number(width);
      const h = height === 'auto' ? autoH : Number(height);

      btn.style.width = `${w}px`;
      btn.style.height = `${h}px`;

      svg.setAttribute('viewBox', `${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`);
      svg.style.transform = angle ? `rotate(${angle}deg)` : '';
      label.style.transform = rotateText && angle ? `rotate(${angle}deg)` : '';
      svg.style.filter = shadow ? `drop-shadow(${shadow})` : '';

      svg.innerHTML = '';

      let fillAttr = fill;
      if (fill && typeof fill === 'object' && Array.isArray(fill.stops)) {
        const defs = el('defs');
        const grad = el('linearGradient', {
          id: gradId,
          x1: '0%',
          y1: '0%',
          x2: '100%',
          y2: '100%',
        });
        fill.stops.forEach((s) => {
          grad.appendChild(
            el('stop', { offset: s.offset || '0%', 'stop-color': s.color })
          );
        });
        defs.appendChild(grad);
        svg.appendChild(defs);
        fillAttr = `url(#${gradId})`;
      }

      const geom = buildGeometry(w, h, cornerRadius);

      if (glassEl) {
        glassEl.style.clipPath = `path('${geom.fillPath}')`;
        glassEl.style.transform = angle ? `rotate(${angle}deg)` : '';
      }

      svg.appendChild(
        el('path', {
          d: geom.fillPath,
          fill: fillAttr,
          stroke: 'none',
        })
      );

      const edges = [geom.leftEdge, geom.centerTopArc, geom.rightEdge];
      edges.forEach((d, i) => {
        if (widths[i] <= 0) return;
        svg.appendChild(
          el('path', {
            d,
            fill: 'none',
            stroke: colors[i],
            'stroke-width': widths[i],
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          })
        );
      });
    }

    // Defer initial render until mounted or next frame so 'auto' can measure text
    requestAnimationFrame(render);

    // Directional Hover Pull (5 zones) & Click Press-In
    let isClicking = false;
    let clickHoldTimer = null;
    let clickResetTimer = null;
    let activeZone = 'center';

    function setTransform(transition, transform) {
      btn.style.transition = `${transition}, filter 0.15s ease, opacity 0.15s ease`;
      btn.style.transform = transform;
    }

    btn.addEventListener('mousemove', (e) => {
      if (btn.disabled || isClicking) return;
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - rect.left) / rect.width - 0.5;
      const dy = (e.clientY - rect.top) / rect.height - 0.5;

      let zone = 'center';
      if (Math.abs(dx) >= 0.18 || Math.abs(dy) >= 0.18) {
        if (Math.abs(dx) > Math.abs(dy)) {
          zone = dx < 0 ? 'left' : 'right';
        } else {
          zone = dy < 0 ? 'top' : 'bottom';
        }
      }

      if (zone === activeZone) return;
      activeZone = zone;

      if (zone === 'center') {
        setTransform('transform 240ms ease-in-out', 'translate(0px, 0px) scale(1)');
        return;
      }

      const shiftX = Math.min(30, rect.width * 0.16);
      const shiftY = Math.min(21, rect.height * 0.22);
      const tx = zone === 'left' ? -shiftX : zone === 'right' ? shiftX : 0;
      const ty = zone === 'top' ? -shiftY : zone === 'bottom' ? shiftY : 0;
      setTransform('transform 220ms ease-out', `translate(${tx}px, ${ty}px) scale(1.045)`);
    });

    btn.addEventListener('mouseleave', () => {
      if (isClicking) return;
      activeZone = 'center';
      setTransform('transform 240ms ease-in-out', 'translate(0px, 0px) scale(1)');
    });

    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      isClicking = true;
      activeZone = 'center';
      clearTimeout(clickHoldTimer);
      clearTimeout(clickResetTimer);

      setTransform('transform 75ms ease-out', 'translateY(19px) scale(0.84)');

      clickHoldTimer = setTimeout(() => {
        setTransform('transform 150ms ease-out', 'translate(0px, 0px) scale(1)');
        clickResetTimer = setTimeout(() => {
          isClicking = false;
        }, 150);
      }, 75 + 120);
    });

    return {
      getElement: () => btn,
      setText: (newText) => {
        label.textContent = newText;
        render();
      },
      getClass: () => btn.className,
      setClass: (cls) => {
        btn.className = `pizza-btn ${cls || ''}`.trim();
      },
    };
  }

  global.createPizzaButton = createPizzaButton;
})(window);
