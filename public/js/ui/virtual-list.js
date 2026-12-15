// ============================================================================
// Audify Bounded-DOM Virtual List Engine
// Renders only visible rows + overscan so 10,000+ track lists scroll at 60fps
// ============================================================================

(function initAudifyVirtualList() {
  if (typeof window === 'undefined') return;
  if (window.__audifyVirtualList) return;

  function mount(container, items, { rowHeight = 62, overscan = 8, renderRow } = {}) {
    if (!container || typeof renderRow !== 'function') return () => {};
    const list = Array.isArray(items) ? items : [];
    container.innerHTML = '';

    // For small lists (< 45 items), render directly to avoid unnecessary wrapper overhead
    if (list.length < 45) {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < list.length; i++) {
        const el = renderRow(list[i], i);
        if (el) frag.appendChild(el);
      }
      container.appendChild(frag);
      return () => {};
    }

    const totalHeight = list.length * rowHeight;
    const spacer = document.createElement('div');
    spacer.style.position = 'relative';
    spacer.style.width = '100%';
    spacer.style.height = `${totalHeight}px`;

    const viewport = document.createElement('div');
    viewport.style.position = 'absolute';
    viewport.style.left = '0';
    viewport.style.right = '0';
    viewport.style.top = '0';
    viewport.style.willChange = 'transform';

    spacer.appendChild(viewport);
    container.appendChild(spacer);

    let lastStart = -1;
    let lastEnd = -1;
    let lastViewH = -1;
    let rafId = null;
    let ro = null;

    function update() {
      rafId = null;
      const scrollTop = container.scrollTop || 0;
      const viewH = container.clientHeight || 480;
      const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
      const end = Math.min(list.length, Math.ceil((scrollTop + viewH) / rowHeight) + overscan);
      if (start === lastStart && end === lastEnd && viewH === lastViewH) return;
      lastStart = start;
      lastEnd = end;
      lastViewH = viewH;

      viewport.style.transform = `translate3d(0, ${start * rowHeight}px, 0)`;
      const frag = document.createDocumentFragment();
      for (let i = start; i < end; i++) {
        const el = renderRow(list[i], i);
        if (el) {
          el.style.height = `${rowHeight}px`;
          el.style.boxSizing = 'border-box';
          frag.appendChild(el);
        }
      }
      viewport.innerHTML = '';
      viewport.appendChild(frag);
    }

    function onScroll() {
      if (!rafId) rafId = requestAnimationFrame(update);
    }

    container.addEventListener('scroll', onScroll, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        onScroll();
      });
      ro.observe(container);
    }
    update();

    return () => {
      container.removeEventListener('scroll', onScroll);
      if (ro) {
        try { ro.disconnect(); } catch {}
        ro = null;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  }

  window.__audifyVirtualList = { mount };
})();
