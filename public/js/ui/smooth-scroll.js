// =========================================================================
// Audify Core Smoothness & Momentum Scrolling Suite
// Powered by Lenis, GPU Hardware Acceleration & Emil Kowalski Physics
// =========================================================================

(function initAudifySmoothScrollModule() {
  if (typeof window === 'undefined') return;
  if (window.__audify_smooth_scroll_initialized) return;
  window.__audify_smooth_scroll_initialized = true;

  function setupLenisEngine() {
    const isTouchPrimary = window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches;
    const reducedMotionMql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let isReducedMotion = Boolean(reducedMotionMql && reducedMotionMql.matches);

    let lenis = null;
    let bodyObserver = null;
    const observedModals = new WeakSet();

    function isAnyModalOpen() {
      const eqOverlay = document.getElementById('audify-eq-overlay');
      const isEqOpen = !!(eqOverlay && (eqOverlay.classList.contains('open') || eqOverlay.style.display === 'flex'));
      const isSheetOpen = document.body.classList.contains('audify-sheet-open') || !!document.querySelector('.audify-artist-sheet-backdrop');
      const isArtistModalOpen = !!document.querySelector('.audify-artist-modal:not(.hidden)');
      const isLikedOpen = !!document.querySelector('.audify-liked-backdrop');
      const isGoogleOpen = !!document.querySelector('.audify-google-backdrop');
      const isAriaModalOpen = !!document.querySelector('[aria-modal="true"]:not(.hidden)');
      return isEqOpen || isSheetOpen || isArtistModalOpen || isLikedOpen || isGoogleOpen || isAriaModalOpen;
    }

    let wasStopped = false;
    function syncModalScrollLock() {
      if (!lenis) return;
      const shouldStop = isReducedMotion || isAnyModalOpen();
      if (shouldStop !== wasStopped) {
        wasStopped = shouldStop;
        if (shouldStop) lenis.stop();
        else lenis.start();
      }
    }

    function observeModalNodes() {
      if (!bodyObserver) return;
      ['#audify-eq-overlay', '.audify-artist-modal'].forEach((sel) => {
        const el = document.querySelector(sel);
        if (el && !observedModals.has(el)) {
          observedModals.add(el);
          bodyObserver.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
        }
      });
    }

    function createLenisIfReady() {
      if (lenis || isTouchPrimary || isReducedMotion || typeof Lenis === 'undefined') return;
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Exponential decay curve for luxury momentum glide
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 1.08,
        autoRaf: true,
        prevent: (node) => Boolean(
          node &&
          node.closest &&
          node.closest('[data-lenis-prevent], .audify-artist-body, .audify-liked-list, .audify-google-account-list, .audify-google-dialog, .audify-artist-modal:not(.hidden), .audify-liked-backdrop, .audify-google-backdrop, #audify-eq-overlay.open, [aria-modal="true"]:not(.hidden)')
        )
      });
      window.__audify_lenis = lenis;

      // Lightweight non-subtree observer: avoids firing on every waveform/timer tick
      bodyObserver = new MutationObserver(() => {
        observeModalNodes();
        syncModalScrollLock();
      });
      bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: false });
      observeModalNodes();
      syncModalScrollLock();
    }

    if (!isTouchPrimary && !isReducedMotion && typeof Lenis === 'undefined') {
      setTimeout(setupLenisEngine, 100);
      return;
    }

    createLenisIfReady();

    if (reducedMotionMql) {
      const onMotionChange = (e) => {
        isReducedMotion = Boolean(e.matches);
        if (!isReducedMotion) createLenisIfReady();
        syncModalScrollLock();
      };
      if (typeof reducedMotionMql.addEventListener === 'function') {
        reducedMotionMql.addEventListener('change', onMotionChange);
      } else if (typeof reducedMotionMql.addListener === 'function') {
        reducedMotionMql.addListener(onMotionChange);
      }
    }

    // Helper: Scroll smoothly to an element, selector, or Y coordinate
    window.audifyScrollTo = (target, opts = {}) => {
      try {
        if (lenis && !isReducedMotion && !isAnyModalOpen()) {
          lenis.scrollTo(target, {
            duration: 1.1,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            ...opts
          });
          return;
        }
      } catch (_) {}
      const behavior = isReducedMotion ? 'auto' : 'smooth';
      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior });
      } else if (typeof target === 'string') {
        const el = document.querySelector(target);
        if (el) el.scrollIntoView({ behavior });
      }
    };

    // Global tactile squeeze listener using individual CSS `scale` (preserves translate(-50%, -50%) on centered buttons)
    let activeSqueezeEl = null;
    const SQUEEZE_SELECTOR = '.audify-pill-btn, .audify-artist-card, .squeeze, .audify-eq-preset-btn, .audify-eq-theme-pill';

    function releaseActiveSqueeze() {
      if (activeSqueezeEl) {
        activeSqueezeEl.style.scale = '';
        activeSqueezeEl = null;
      }
    }

    document.addEventListener('pointerdown', (e) => {
      if (isReducedMotion) return;
      const target = e.target.closest(SQUEEZE_SELECTOR);
      if (target && !target.disabled) {
        if (activeSqueezeEl && activeSqueezeEl !== target) {
          activeSqueezeEl.style.scale = '';
        }
        activeSqueezeEl = target;
        target.style.scale = '0.95';
      }
    }, { passive: true });

    document.addEventListener('pointerup', releaseActiveSqueeze, { passive: true });
    document.addEventListener('pointercancel', releaseActiveSqueeze, { passive: true });
    window.addEventListener('blur', releaseActiveSqueeze, { passive: true });

    console.log('[Audify Smooth] 🚀 Core Lenis luxury momentum scroll & tactile physics initialized.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupLenisEngine);
  } else {
    setupLenisEngine();
  }
})();
