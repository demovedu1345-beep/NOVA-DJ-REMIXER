// =========================================================================
// Audify Viewport Perimeter RGB Aurora Border, Shockwave & HUD Badge Engine
// Award-Winning Ultra-Tier Anti-Slop Motion & Optical Laser FX Architecture
// Inspired by MotionSites, Linear, Emil Kowalski Tactile Squeeze Physics
// =========================================================================

(function initAudifyRgbAuroraBorderModule() {
  if (typeof window === 'undefined') return;
  if (window.__audify_rgb_aurora_border_loaded) return;
  window.__audify_rgb_aurora_border_loaded = true;

  // -----------------------------------------------------------------------
  // 1. The 8 Distinctive Motion Pattern Definitions
  // -----------------------------------------------------------------------
  const AURORA_PATTERNS = [
    {
      id: 'pattern-1',
      num: 1,
      name: 'Prismatic RGB Spectrum',
      tag: '🌈 PRISMATIC RGB SPECTRUM',
      subtext: 'react.dev Continuous Fluid Rainbow Aurora',
      className: 'pattern-prismatic',
      primaryColor: '#00f0ff',
      secondaryColor: '#ff0080',
      glowColor: 'rgba(0, 240, 255, 0.45)',
      shockwaveColor: 'rgba(0, 240, 255, 0.95)',
      flashColor: 'rgba(255, 0, 128, 0.32)',
      flare1: '#00f0ff',
      flare2: '#ff0080',
      colors: ['#ff0055', '#ff7700', '#ffd000', '#00ff87', '#00f0ff', '#0066ff', '#7928ca', '#ff0080']
    },
    {
      id: 'pattern-2',
      num: 2,
      name: 'Cyber Neon Laser Sweep',
      tag: '⚡ CYBER NEON LASER SWEEP',
      subtext: 'Cyan & Magenta Perimeter Laser Accelerator',
      className: 'pattern-cyber-neon',
      primaryColor: '#00f0ff',
      secondaryColor: '#e100ff',
      glowColor: 'rgba(0, 240, 255, 0.5)',
      shockwaveColor: 'rgba(225, 0, 255, 0.98)',
      flashColor: 'rgba(0, 240, 255, 0.35)',
      flare1: '#00f0ff',
      flare2: '#e100ff',
      colors: ['#00f0ff', '#e100ff']
    },
    {
      id: 'pattern-3',
      num: 3,
      name: 'Emerald Aurora Borealis',
      tag: '🌌 EMERALD BOREALIS',
      subtext: 'Vibrant Green + Teal + Indigo Wave Ribbon',
      className: 'pattern-emerald-borealis',
      primaryColor: '#00ff87',
      secondaryColor: '#00e5ff',
      glowColor: 'rgba(0, 255, 135, 0.48)',
      shockwaveColor: 'rgba(0, 229, 255, 0.95)',
      flashColor: 'rgba(0, 255, 135, 0.32)',
      flare1: '#00ff87',
      flare2: '#00e5ff',
      colors: ['#00ff87', '#00e5ff', '#4338ca']
    },
    {
      id: 'pattern-4',
      num: 4,
      name: 'Solar Plasma Flare',
      tag: '🔥 SOLAR PLASMA FLARE',
      subtext: 'Gold + Crimson + Neon Orange High-Heat Plasma',
      className: 'pattern-solar-plasma',
      primaryColor: '#ffd000',
      secondaryColor: '#ff0055',
      glowColor: 'rgba(255, 107, 0, 0.52)',
      shockwaveColor: 'rgba(255, 208, 0, 0.98)',
      flashColor: 'rgba(255, 0, 85, 0.36)',
      flare1: '#ffd000',
      flare2: '#ff0055',
      colors: ['#ffd000', '#ff0055', '#ff6b00']
    },
    {
      id: 'pattern-5',
      num: 5,
      name: 'Ultraviolet Hyperdrive',
      tag: '🚀 ULTRAVIOLET HYPERDRIVE',
      subtext: 'Violet + Neon Pink + Laser Cyan Velocity',
      className: 'pattern-ultraviolet',
      primaryColor: '#7928ca',
      secondaryColor: '#ff0080',
      glowColor: 'rgba(121, 40, 202, 0.5)',
      shockwaveColor: 'rgba(255, 0, 128, 0.98)',
      flashColor: 'rgba(0, 223, 216, 0.35)',
      flare1: '#ff0080',
      flare2: '#00dfd8',
      colors: ['#7928ca', '#ff0080', '#00dfd8']
    },
    {
      id: 'pattern-6',
      num: 6,
      name: 'Acid Lime Velocity',
      tag: '⚡ ACID LIME VELOCITY',
      subtext: 'Audify Signature Lime + Electric Cyan Laser',
      className: 'pattern-acid-lime',
      primaryColor: '#D4FF00',
      secondaryColor: '#00ffff',
      glowColor: 'rgba(212, 255, 0, 0.55)',
      shockwaveColor: 'rgba(212, 255, 0, 0.98)',
      flashColor: 'rgba(0, 255, 255, 0.35)',
      flare1: '#D4FF00',
      flare2: '#00ffff',
      colors: ['#D4FF00', '#00ffff']
    },
    {
      id: 'pattern-7',
      num: 7,
      name: 'Optical Diffraction Prism',
      tag: '💎 OPTICAL DIFFRACTION PRISM',
      subtext: 'Pure R/G/B Phase-Shifted Specular Glints',
      className: 'pattern-optical-diffraction',
      primaryColor: '#ffffff',
      secondaryColor: '#00f0ff',
      glowColor: 'rgba(255, 255, 255, 0.45)',
      shockwaveColor: 'rgba(255, 255, 255, 0.98)',
      flashColor: 'rgba(0, 240, 255, 0.3)',
      flare1: '#ff0055',
      flare2: '#00ffff',
      colors: ['#ff0000', '#ffffff', '#00ff00', '#ffffff', '#0000ff']
    },
    {
      id: 'pattern-8',
      num: 8,
      name: 'Miami Synthwave Mirage',
      tag: '🌅 MIAMI SYNTHWAVE MIRAGE',
      subtext: 'Sunset Coral + Flamingo + Synth Purple Dusk',
      className: 'pattern-miami-synthwave',
      primaryColor: '#ff7e5f',
      secondaryColor: '#feb47b',
      glowColor: 'rgba(255, 126, 95, 0.5)',
      shockwaveColor: 'rgba(254, 180, 123, 0.98)',
      flashColor: 'rgba(185, 43, 39, 0.35)',
      flare1: '#ff7e5f',
      flare2: '#feb47b',
      colors: ['#ff7e5f', '#feb47b', '#b92b27']
    }
  ];

  let currentPatternIndex = 0;
  let badgeDismissTimer = null;
  let badgeExitTimer = null;
  let lastMeasureDropTime = 0;
  let lastBarPhase = -1;

  const reducedMotionMql = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let isReducedMotion = Boolean(reducedMotionMql && reducedMotionMql.matches);
  if (reducedMotionMql) {
    const onMotionChange = (e) => { isReducedMotion = Boolean(e.matches); };
    if (typeof reducedMotionMql.addEventListener === 'function') {
      reducedMotionMql.addEventListener('change', onMotionChange);
    } else if (typeof reducedMotionMql.addListener === 'function') {
      reducedMotionMql.addListener(onMotionChange);
    }
  }

  const hoverCapableMql = typeof window.matchMedia === 'function' ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
  let isHoverCapable = Boolean(hoverCapableMql && hoverCapableMql.matches);
  if (hoverCapableMql) {
    const onHoverChange = (e) => { isHoverCapable = Boolean(e.matches); };
    if (typeof hoverCapableMql.addEventListener === 'function') {
      hoverCapableMql.addEventListener('change', onHoverChange);
    } else if (typeof hoverCapableMql.addListener === 'function') {
      hoverCapableMql.addListener(onHoverChange);
    }
  }

  // -----------------------------------------------------------------------
  // 2. High-Craft Stylesheet Injection (GPU Composited, Zero Repaint Churn)
  // -----------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById('audify-rgb-aurora-styles')) return;
    const style = document.createElement('style');
    style.id = 'audify-rgb-aurora-styles';
    style.textContent = `
      /* 1. Viewport Perimeter RGB Aurora Border Root */
      #audify-rgb-aurora-border {
        position: fixed !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        height: 100dvh !important;
        max-width: 100% !important;
        max-height: 100dvh !important;
        pointer-events: none !important;
        z-index: 10 !important;
        overflow: hidden !important;
        contain: strict !important;
        user-select: none !important;
      }

      /* 1px Obsidian Border (color modulated cleanly without 60Hz box-shadow repaints) */
      #audify-rgb-aurora-border .audify-aurora-obsidian-border {
        position: absolute !important;
        inset: 0 !important;
        pointer-events: none !important;
        border: 1px solid var(--audify-border-stroke, rgba(255, 255, 255, 0.08)) !important;
        transition: border-color 0.14s cubic-bezier(0.16, 1, 0.3, 1) !important;
        z-index: 1 !important;
      }

      /* Inward Ambient Edge Glow (static shadow, GPU opacity-modulated) */
      #audify-rgb-aurora-border .audify-aurora-inward-glow {
        position: absolute !important;
        inset: 0 !important;
        pointer-events: none !important;
        box-shadow: inset 0 0 38px var(--aurora-glow-color, rgba(0, 240, 255, 0.34)) !important;
        opacity: 0.72;
        will-change: opacity;
        transition: opacity 0.14s cubic-bezier(0.16, 1, 0.3, 1) !important;
        z-index: 2 !important;
      }

      /* Perimeter Base Laser Beams (pure transform: translate3d, zero background-position/blur repaints) */
      #audify-rgb-aurora-border .audify-aurora-beam {
        position: absolute !important;
        pointer-events: none !important;
        z-index: 3 !important;
        will-change: transform, opacity !important;
      }

      #audify-rgb-aurora-border .audify-aurora-beam-top {
        top: 0 !important;
        left: 0 !important;
        width: 200% !important;
        height: 2px !important;
      }

      #audify-rgb-aurora-border .audify-aurora-beam-bottom {
        bottom: 0 !important;
        left: 0 !important;
        width: 200% !important;
        height: 2px !important;
      }

      #audify-rgb-aurora-border .audify-aurora-beam-left {
        top: 0 !important;
        left: 0 !important;
        width: 2px !important;
        height: 200% !important;
      }

      #audify-rgb-aurora-border .audify-aurora-beam-right {
        top: 0 !important;
        right: 0 !important;
        width: 2px !important;
        height: 200% !important;
      }

      /* Traveling Electric Neon Streaks along Perimeter (pure transform: translate3d) */
      #audify-rgb-aurora-border .audify-neon-streak {
        position: absolute !important;
        pointer-events: none !important;
        z-index: 4 !important;
        opacity: var(--audify-streak-opacity, 0.4) !important;
        will-change: transform, opacity !important;
      }

      #audify-rgb-aurora-border .audify-neon-streak-top {
        top: 0 !important;
        left: 0 !important;
        width: 50% !important;
        height: 2px !important;
        background: linear-gradient(90deg, transparent 0%, #D4FF00 42%, #ffffff 50%, var(--aurora-primary, #00f0ff) 58%, transparent 100%) !important;
        animation: audifyStreakTranslateH 2.2s linear infinite !important;
      }

      #audify-rgb-aurora-border .audify-neon-streak-bottom {
        bottom: 0 !important;
        left: 0 !important;
        width: 50% !important;
        height: 2px !important;
        background: linear-gradient(90deg, transparent 0%, var(--aurora-primary, #00f0ff) 42%, #ffffff 50%, #D4FF00 58%, transparent 100%) !important;
        animation: audifyStreakTranslateHReverse 2.2s linear infinite !important;
      }

      #audify-rgb-aurora-border .audify-neon-streak-left {
        top: 0 !important;
        left: 0 !important;
        width: 2px !important;
        height: 50% !important;
        background: linear-gradient(180deg, transparent 0%, var(--aurora-primary, #00f0ff) 42%, #ffffff 50%, #D4FF00 58%, transparent 100%) !important;
        animation: audifyStreakTranslateVReverse 2.2s linear infinite !important;
      }

      #audify-rgb-aurora-border .audify-neon-streak-right {
        top: 0 !important;
        right: 0 !important;
        width: 2px !important;
        height: 50% !important;
        background: linear-gradient(180deg, transparent 0%, #D4FF00 42%, #ffffff 50%, var(--aurora-primary, #00f0ff) 58%, transparent 100%) !important;
        animation: audifyStreakTranslateV 2.2s linear infinite !important;
      }

      @keyframes audifyStreakTranslateH {
        0% { transform: translate3d(-100%, 0, 0); }
        100% { transform: translate3d(200%, 0, 0); }
      }
      @keyframes audifyStreakTranslateHReverse {
        0% { transform: translate3d(200%, 0, 0); }
        100% { transform: translate3d(-100%, 0, 0); }
      }
      @keyframes audifyStreakTranslateV {
        0% { transform: translate3d(0, -100%, 0); }
        100% { transform: translate3d(0, 200%, 0); }
      }
      @keyframes audifyStreakTranslateVReverse {
        0% { transform: translate3d(0, 200%, 0); }
        100% { transform: translate3d(0, -100%, 0); }
      }

      /* Corner Light Leaks & Flares (smooth radial gradients, zero expensive blur filters) */
      #audify-rgb-aurora-border .audify-corner-flare {
        position: absolute !important;
        width: 180px !important;
        height: 180px !important;
        pointer-events: none !important;
        opacity: 0.55;
        z-index: 5 !important;
        will-change: transform, opacity;
        transition: transform 0.14s ease-out, opacity 0.18s ease-out !important;
      }

      #audify-rgb-aurora-border .audify-corner-flare.top-left {
        top: -50px !important;
        left: -50px !important;
        background: radial-gradient(circle at 40% 40%, var(--flare-c1, #00f0ff) 0%, var(--flare-c2, #ff0080) 32%, transparent 68%) !important;
      }

      #audify-rgb-aurora-border .audify-corner-flare.top-right {
        top: -50px !important;
        right: -50px !important;
        background: radial-gradient(circle at 60% 40%, var(--flare-c2, #ff0080) 0%, var(--flare-c1, #00f0ff) 32%, transparent 68%) !important;
      }

      #audify-rgb-aurora-border .audify-corner-flare.bottom-right {
        bottom: -50px !important;
        right: -50px !important;
        background: radial-gradient(circle at 60% 60%, var(--flare-c1, #00f0ff) 0%, var(--flare-c2, #ffd000) 32%, transparent 68%) !important;
      }

      #audify-rgb-aurora-border .audify-corner-flare.bottom-left {
        bottom: -50px !important;
        left: -50px !important;
        background: radial-gradient(circle at 40% 60%, var(--flare-c2, #ffd000) 0%, var(--flare-c1, #00f0ff) 32%, transparent 68%) !important;
      }

      /* 4-Corner Strobe Sparks for Measure Drops (Beat 1 of 4) */
      #audify-rgb-aurora-border .audify-corner-spark {
        position: absolute !important;
        width: 28px !important;
        height: 28px !important;
        pointer-events: none !important;
        z-index: 6 !important;
        opacity: 0 !important;
        will-change: transform, opacity !important;
      }

      #audify-rgb-aurora-border .audify-corner-spark.top-left,
      #audify-rgb-aurora-border .audify-corner-spark.spark-tl {
        top: 0 !important;
        left: 0 !important;
      }
      #audify-rgb-aurora-border .audify-corner-spark.top-right,
      #audify-rgb-aurora-border .audify-corner-spark.spark-tr {
        top: 0 !important;
        right: 0 !important;
      }
      #audify-rgb-aurora-border .audify-corner-spark.bottom-right,
      #audify-rgb-aurora-border .audify-corner-spark.spark-br {
        bottom: 0 !important;
        right: 0 !important;
      }
      #audify-rgb-aurora-border .audify-corner-spark.bottom-left,
      #audify-rgb-aurora-border .audify-corner-spark.spark-bl {
        bottom: 0 !important;
        left: 0 !important;
      }

      .audify-spark-core {
        position: absolute !important;
        width: 12px !important;
        height: 12px !important;
        border-radius: 50% !important;
        background: #ffffff !important;
        box-shadow: 0 0 12px #ffffff, 0 0 22px #D4FF00 !important;
        transform: translate3d(-50%, -50%, 0) !important;
      }

      .audify-spark-trail-h,
      .audify-spark-trail-v {
        position: absolute !important;
        pointer-events: none !important;
        opacity: 0 !important;
        will-change: transform, opacity !important;
      }

      .audify-strobe-sparking .audify-corner-spark {
        opacity: 1 !important;
        animation: audifyCornerStrobeFlash 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      .audify-strobe-sparking .spark-tl .audify-spark-trail-h {
        top: 0; left: 0; height: 2.5px; width: 220px;
        background: linear-gradient(90deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootRight 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }
      .audify-strobe-sparking .spark-tl .audify-spark-trail-v {
        top: 0; left: 0; width: 2.5px; height: 220px;
        background: linear-gradient(180deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootDown 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      .audify-strobe-sparking .spark-tr .audify-spark-trail-h {
        top: 0; right: 0; height: 2.5px; width: 220px;
        background: linear-gradient(-90deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootLeft 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }
      .audify-strobe-sparking .spark-tr .audify-spark-trail-v {
        top: 0; right: 0; width: 2.5px; height: 220px;
        background: linear-gradient(180deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootDown 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      .audify-strobe-sparking .spark-br .audify-spark-trail-h {
        bottom: 0; right: 0; height: 2.5px; width: 220px;
        background: linear-gradient(-90deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootLeft 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }
      .audify-strobe-sparking .spark-br .audify-spark-trail-v {
        bottom: 0; right: 0; width: 2.5px; height: 220px;
        background: linear-gradient(0deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootUp 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      .audify-strobe-sparking .spark-bl .audify-spark-trail-h {
        bottom: 0; left: 0; height: 2.5px; width: 220px;
        background: linear-gradient(90deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootRight 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }
      .audify-strobe-sparking .spark-bl .audify-spark-trail-v {
        bottom: 0; left: 0; width: 2.5px; height: 220px;
        background: linear-gradient(0deg, #ffffff, #D4FF00, transparent);
        animation: audifyShootUp 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      @keyframes audifyShootRight {
        0% { transform: scale3d(0.05, 1, 1) translate3d(0, 0, 0); opacity: 1; transform-origin: left; }
        55% { transform: scale3d(1, 1, 1) translate3d(40px, 0, 0); opacity: 0.9; }
        100% { transform: scale3d(1.6, 1, 1) translate3d(140px, 0, 0); opacity: 0; }
      }
      @keyframes audifyShootLeft {
        0% { transform: scale3d(0.05, 1, 1) translate3d(0, 0, 0); opacity: 1; transform-origin: right; }
        55% { transform: scale3d(1, 1, 1) translate3d(-40px, 0, 0); opacity: 0.9; }
        100% { transform: scale3d(1.6, 1, 1) translate3d(-140px, 0, 0); opacity: 0; }
      }
      @keyframes audifyShootDown {
        0% { transform: scale3d(1, 0.05, 1) translate3d(0, 0, 0); opacity: 1; transform-origin: top; }
        55% { transform: scale3d(1, 1, 1) translate3d(0, 40px, 0); opacity: 0.9; }
        100% { transform: scale3d(1, 1.6, 1) translate3d(0, 140px, 0); opacity: 0; }
      }
      @keyframes audifyShootUp {
        0% { transform: scale3d(1, 0.05, 1) translate3d(0, 0, 0); opacity: 1; transform-origin: bottom; }
        55% { transform: scale3d(1, 1, 1) translate3d(0, -40px, 0); opacity: 0.9; }
        100% { transform: scale3d(1, 1.6, 1) translate3d(0, -140px, 0); opacity: 0; }
      }
      @keyframes audifyCornerStrobeFlash {
        0% { transform: scale3d(2.0, 2.0, 1); opacity: 1; }
        40% { transform: scale3d(1.35, 1.35, 1); opacity: 0.85; }
        100% { transform: scale3d(0.85, 0.85, 1); opacity: 0; }
      }

      /* ------------------------------------------------------------- */
      /* 2. Distinctive Motion Pattern Implementations (Transform Only)  */
      /* ------------------------------------------------------------- */
      @keyframes audifyBeamSlideH {
        0% { transform: translate3d(0%, 0, 0); }
        100% { transform: translate3d(-50%, 0, 0); }
      }
      @keyframes audifyBeamSlideHReverse {
        0% { transform: translate3d(-50%, 0, 0); }
        100% { transform: translate3d(0%, 0, 0); }
      }
      @keyframes audifyBeamSlideV {
        0% { transform: translate3d(0, 0%, 0); }
        100% { transform: translate3d(0, -50%, 0); }
      }
      @keyframes audifyBeamSlideVReverse {
        0% { transform: translate3d(0, -50%, 0); }
        100% { transform: translate3d(0, 0%, 0); }
      }
      @keyframes audifyBeamSweepH {
        0% { transform: translate3d(-45%, 0, 0); opacity: 0.25; }
        50% { opacity: 1; }
        100% { transform: translate3d(100%, 0, 0); opacity: 0.25; }
      }
      @keyframes audifyBeamSweepV {
        0% { transform: translate3d(0, -45%, 0); opacity: 0.25; }
        50% { opacity: 1; }
        100% { transform: translate3d(0, 100%, 0); opacity: 0.25; }
      }

      /* Pattern 1: Prismatic RGB Spectrum */
      .pattern-prismatic .audify-aurora-beam-top,
      .pattern-prismatic .audify-aurora-beam-bottom {
        background: linear-gradient(90deg, #ff0055, #ff7700, #ffd000, #00ff87, #00f0ff, #0066ff, #7928ca, #ff0080, #ff0055, #ff7700, #ffd000, #00ff87, #00f0ff, #0066ff, #7928ca, #ff0080, #ff0055) !important;
        animation: audifyBeamSlideH 3.2s linear infinite !important;
      }
      .pattern-prismatic .audify-aurora-beam-bottom {
        animation-name: audifyBeamSlideHReverse !important;
      }
      .pattern-prismatic .audify-aurora-beam-left,
      .pattern-prismatic .audify-aurora-beam-right {
        background: linear-gradient(180deg, #ff0055, #ff7700, #ffd000, #00ff87, #00f0ff, #0066ff, #7928ca, #ff0080, #ff0055, #ff7700, #ffd000, #00ff87, #00f0ff, #0066ff, #7928ca, #ff0080, #ff0055) !important;
        animation: audifyBeamSlideV 3.2s linear infinite !important;
      }
      .pattern-prismatic .audify-aurora-beam-left {
        animation-name: audifyBeamSlideVReverse !important;
      }

      /* Pattern 2: Cyber Neon Laser Sweep */
      .pattern-cyber-neon .audify-aurora-beam-top,
      .pattern-cyber-neon .audify-aurora-beam-bottom {
        width: 55% !important;
        background: linear-gradient(90deg, transparent 0%, #00f0ff 42%, #ffffff 50%, #e100ff 58%, transparent 100%) !important;
        animation: audifyBeamSweepH 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite alternate !important;
      }
      .pattern-cyber-neon .audify-aurora-beam-left,
      .pattern-cyber-neon .audify-aurora-beam-right {
        height: 55% !important;
        background: linear-gradient(180deg, transparent 0%, #e100ff 42%, #ffffff 50%, #00f0ff 58%, transparent 100%) !important;
        animation: audifyBeamSweepV 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite alternate !important;
      }

      /* Pattern 3: Emerald Aurora Borealis */
      .pattern-emerald-borealis .audify-aurora-beam-top,
      .pattern-emerald-borealis .audify-aurora-beam-bottom {
        background: linear-gradient(90deg, #4338ca, #00ff87, #00e5ff, #4338ca, #00ff87, #00e5ff, #4338ca) !important;
        animation: audifyBeamSlideH 4.2s ease-in-out infinite alternate !important;
      }
      .pattern-emerald-borealis .audify-aurora-beam-left,
      .pattern-emerald-borealis .audify-aurora-beam-right {
        background: linear-gradient(180deg, #4338ca, #00ff87, #00e5ff, #4338ca, #00ff87, #00e5ff, #4338ca) !important;
        animation: audifyBeamSlideV 4.2s ease-in-out infinite alternate !important;
      }

      /* Pattern 4: Solar Plasma Flare */
      .pattern-solar-plasma .audify-aurora-beam-top,
      .pattern-solar-plasma .audify-aurora-beam-bottom {
        background: linear-gradient(90deg, #ff0055, #ff6b00, #ffd000, #ff0055, #ff6b00, #ffd000, #ff0055) !important;
        animation: audifyBeamSlideH 2.0s linear infinite !important;
      }
      .pattern-solar-plasma .audify-aurora-beam-left,
      .pattern-solar-plasma .audify-aurora-beam-right {
        background: linear-gradient(180deg, #ff0055, #ff6b00, #ffd000, #ff0055, #ff6b00, #ffd000, #ff0055) !important;
        animation: audifyBeamSlideV 2.0s linear infinite !important;
      }

      /* Pattern 5: Ultraviolet Hyperdrive */
      .pattern-ultraviolet .audify-aurora-beam-top,
      .pattern-ultraviolet .audify-aurora-beam-bottom {
        background: linear-gradient(90deg, #7928ca, #ff0080, #00dfd8, #7928ca, #ff0080, #00dfd8, #7928ca) !important;
        animation: audifyBeamSlideH 1.6s linear infinite !important;
      }
      .pattern-ultraviolet .audify-aurora-beam-left,
      .pattern-ultraviolet .audify-aurora-beam-right {
        background: linear-gradient(180deg, #7928ca, #ff0080, #00dfd8, #7928ca, #ff0080, #00dfd8, #7928ca) !important;
        animation: audifyBeamSlideV 1.6s linear infinite !important;
      }

      /* Pattern 6: Acid Lime Velocity */
      .pattern-acid-lime .audify-aurora-beam-top,
      .pattern-acid-lime .audify-aurora-beam-bottom {
        background: linear-gradient(90deg, #D4FF00, #00ffff, #D4FF00, #00ffff, #D4FF00) !important;
        animation: audifyBeamSlideH 1.3s linear infinite !important;
      }
      .pattern-acid-lime .audify-aurora-beam-left,
      .pattern-acid-lime .audify-aurora-beam-right {
        background: linear-gradient(180deg, #D4FF00, #00ffff, #D4FF00, #00ffff, #D4FF00) !important;
        animation: audifyBeamSlideV 1.3s linear infinite !important;
      }

      /* Pattern 7: Optical Diffraction Prism */
      .pattern-optical-diffraction .audify-aurora-beam-top,
      .pattern-optical-diffraction .audify-aurora-beam-bottom {
        background: linear-gradient(90deg, #ff0000, #ffffff, #00ff00, #ffffff, #0000ff, #ffffff, #ff0000, #ffffff, #00ff00, #ffffff, #0000ff, #ffffff, #ff0000) !important;
        animation: audifyBeamSlideH 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite !important;
      }
      .pattern-optical-diffraction .audify-aurora-beam-left,
      .pattern-optical-diffraction .audify-aurora-beam-right {
        background: linear-gradient(180deg, #ff0000, #ffffff, #00ff00, #ffffff, #0000ff, #ffffff, #ff0000, #ffffff, #00ff00, #ffffff, #0000ff, #ffffff, #ff0000) !important;
        animation: audifyBeamSlideV 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite !important;
      }

      /* Pattern 8: Miami Synthwave Mirage */
      .pattern-miami-synthwave .audify-aurora-beam-top,
      .pattern-miami-synthwave .audify-aurora-beam-bottom {
        background: linear-gradient(90deg, #b92b27, #ff7e5f, #feb47b, #b92b27, #ff7e5f, #feb47b, #b92b27) !important;
        animation: audifyBeamSlideH 3.4s ease-in-out infinite alternate !important;
      }
      .pattern-miami-synthwave .audify-aurora-beam-left,
      .pattern-miami-synthwave .audify-aurora-beam-right {
        background: linear-gradient(180deg, #b92b27, #ff7e5f, #feb47b, #b92b27, #ff7e5f, #feb47b, #b92b27) !important;
        animation: audifyBeamSlideV 3.4s ease-in-out infinite alternate !important;
      }

      /* ------------------------------------------------------------- */
      /* 3. Lightweight GPU-Composited Shockwave & Chromatic FX        */
      /* ------------------------------------------------------------- */
      #audify-shockwave-ring {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        width: min(76vmin, 480px) !important;
        height: min(76vmin, 480px) !important;
        border-radius: 50% !important;
        pointer-events: none !important;
        z-index: 9998 !important;
        opacity: 0 !important;
        transform: translate3d(-50%, -50%, 0) scale3d(0.15, 0.15, 1) !important;
        border: 3px solid rgba(255, 255, 255, 0.92) !important;
        box-shadow: 0 0 28px var(--shockwave-color, rgba(0, 240, 255, 0.7)) !important;
        will-change: transform, opacity !important;
      }

      #audify-shockwave-ring.audify-shockwave-active {
        animation: audifyShockwaveChromaticExpand 0.68s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      @keyframes audifyShockwaveChromaticExpand {
        0% {
          opacity: 0.95;
          transform: translate3d(-50%, -50%, 0) scale3d(0.18, 0.18, 1);
        }
        45% {
          opacity: 0.7;
          transform: translate3d(-50%, -50%, 0) scale3d(0.95, 0.95, 1);
        }
        100% {
          opacity: 0;
          transform: translate3d(-50%, -50%, 0) scale3d(1.5, 1.5, 1);
        }
      }

      /* 260ms Lightweight Edge Chromatic Pulse (pure transform + opacity, zero filter/box-shadow repaint) */
      #audify-chromatic-glitch {
        position: fixed !important;
        inset: 0 !important;
        pointer-events: none !important;
        z-index: 9997 !important;
        opacity: 0 !important;
        background: radial-gradient(circle at 50% 50%, rgba(212, 255, 0, 0.1) 0%, rgba(255, 0, 128, 0.14) 55%, rgba(0, 240, 255, 0.18) 100%) !important;
        will-change: transform, opacity !important;
      }

      #audify-chromatic-glitch.audify-glitch-active {
        animation: audifyGlitchDisplacement 260ms cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      @keyframes audifyGlitchDisplacement {
        0% {
          opacity: 0.85;
          transform: translate3d(3px, -2px, 0);
        }
        35% {
          opacity: 0.65;
          transform: translate3d(-4px, 2px, 0);
        }
        70% {
          opacity: 0.35;
          transform: translate3d(2px, 0, 0);
        }
        100% {
          opacity: 0;
          transform: translate3d(0, 0, 0);
        }
      }

      .audify-flash-aura {
        position: fixed !important;
        inset: 0 !important;
        pointer-events: none !important;
        z-index: 11 !important;
        background: radial-gradient(circle at 50% 50%, var(--flash-color-1, rgba(212, 255, 0, 0.32)) 0%, var(--flash-color-2, rgba(225, 0, 255, 0.18)) 48%, transparent 76%) !important;
        opacity: 0 !important;
        will-change: opacity !important;
      }

      .audify-flash-aura.audify-flash-active {
        animation: audifyFlashDecay 0.38s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
      }

      @keyframes audifyFlashDecay {
        0% { opacity: 0.85; }
        100% { opacity: 0; }
      }

      /* ------------------------------------------------------------- */
      /* 4. Glassmorphism Floating HUD Toast Badge (Top-Center Band)   */
      /* Never overlaps bottom transport controls or desktop PLAY FULL */
      /* ------------------------------------------------------------- */
      #audify-songchange-badge {
        position: fixed !important;
        top: calc(74px + env(safe-area-inset-top, 0px)) !important;
        left: 50% !important;
        right: auto !important;
        bottom: auto !important;
        transform: translate3d(-50%, -14px, 0) scale(0.95) !important;
        z-index: 9999 !important;
        pointer-events: none !important;
        cursor: default !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 12px !important;
        padding: 9px 18px 9px 14px !important;
        background: rgba(7, 8, 12, 0.94) !important;
        backdrop-filter: blur(12px) saturate(160%) !important;
        -webkit-backdrop-filter: blur(12px) saturate(160%) !important;
        border-radius: 9999px !important;
        border: 1.5px solid rgba(255, 255, 255, 0.14) !important;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.8),
                    0 0 24px var(--badge-glow, rgba(0, 240, 255, 0.3)),
                    inset 0 1px 1px rgba(255, 255, 255, 0.25) !important;
        user-select: none !important;
        white-space: normal !important;
        opacity: 0 !important;
        will-change: transform, opacity !important;
        transition: transform 0.42s cubic-bezier(0.16, 1, 0.3, 1),
                    opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1) !important;
        max-width: min(480px, calc(100vw - 24px)) !important;
        box-sizing: border-box !important;
      }

      body.audify-dock-active #audify-songchange-badge {
        top: calc(114px + env(safe-area-inset-top, 0px)) !important;
      }

      #audify-songchange-badge.audify-badge-show {
        opacity: 1 !important;
        transform: translate3d(-50%, 0, 0) scale(1) !important;
      }

      #audify-songchange-badge.leaving {
        opacity: 0 !important;
        transform: translate3d(-50%, -10px, 0) scale(0.95) !important;
      }

      .audify-badge-led-ring {
        position: relative !important;
        width: 16px !important;
        height: 16px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        flex-shrink: 0 !important;
      }

      .audify-badge-led-ring::before {
        content: '' !important;
        position: absolute !important;
        inset: -3px !important;
        border-radius: 50% !important;
        background: var(--badge-accent, #D4FF00) !important;
        opacity: 0.3 !important;
        animation: audifyLedHalo 1.4s cubic-bezier(0.16, 1, 0.3, 1) infinite alternate !important;
      }

      .audify-badge-led {
        width: 9px !important;
        height: 9px !important;
        border-radius: 50% !important;
        background: var(--badge-accent, #D4FF00) !important;
        box-shadow: 0 0 10px var(--badge-accent, #D4FF00) !important;
        animation: audifyLedPulse 1.2s ease-in-out infinite alternate !important;
        flex-shrink: 0 !important;
      }

      @keyframes audifyLedPulse {
        0% { transform: scale3d(0.85, 0.85, 1); opacity: 0.75; }
        100% { transform: scale3d(1.2, 1.2, 1); opacity: 1; }
      }

      @keyframes audifyLedHalo {
        0% { transform: scale3d(0.8, 0.8, 1); opacity: 0.2; }
        100% { transform: scale3d(1.3, 1.3, 1); opacity: 0.5; }
      }

      .audify-badge-content {
        display: flex !important;
        flex-direction: column !important;
        gap: 3px !important;
        min-width: 0 !important;
        flex: 1 1 auto !important;
      }

      .audify-badge-tag-row {
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        row-gap: 4px !important;
        column-gap: 6px !important;
      }

      .audify-badge-accent {
        font-family: var(--font-anton), 'Anton', 'Syne', sans-serif !important;
        font-size: 10px !important;
        letter-spacing: 0.14em !important;
        text-transform: uppercase !important;
        color: var(--badge-accent, #D4FF00) !important;
        font-weight: 700 !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 5px !important;
        white-space: nowrap !important;
      }

      .audify-badge-pattern-pill {
        font-family: var(--font-anton), 'Anton', 'Syne', sans-serif !important;
        font-size: 9px !important;
        letter-spacing: 0.08em !important;
        text-transform: uppercase !important;
        color: #ffffff !important;
        background: rgba(255, 255, 255, 0.08) !important;
        padding: 1px 7px !important;
        border-radius: 9999px !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        max-width: 100% !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }

      .audify-badge-bpm-pill {
        font-family: var(--font-mono), monospace !important;
        font-size: 9px !important;
        letter-spacing: 0.06em !important;
        text-transform: uppercase !important;
        color: #D4FF00 !important;
        background: rgba(212, 255, 0, 0.12) !important;
        padding: 1px 6px !important;
        border-radius: 4px !important;
        border: 1px solid rgba(212, 255, 0, 0.28) !important;
        font-weight: 600 !important;
        white-space: nowrap !important;
      }

      .audify-badge-title-text {
        font-family: var(--font-anton), 'Anton', 'Syne', sans-serif !important;
        font-size: 15px !important;
        font-weight: 500 !important;
        letter-spacing: 0.05em !important;
        color: #ffffff !important;
        line-height: 1.2 !important;
        text-transform: uppercase !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }

      .audify-badge-artist-text {
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 11px !important;
        color: rgba(255, 255, 255, 0.65) !important;
        letter-spacing: 0.02em !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }

      /* Responsive Mobile Adjustments */
      @media (max-width: 768px) {
        #audify-rgb-aurora-border .audify-corner-flare {
          width: 130px !important;
          height: 130px !important;
        }
        #audify-songchange-badge {
          top: calc(66px + env(safe-area-inset-top, 0px)) !important;
          bottom: auto !important;
          left: 50% !important;
          right: auto !important;
          padding: 8px 14px 8px 12px !important;
          border-radius: 20px !important;
          gap: 10px !important;
          max-width: calc(100vw - 24px) !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
        body.audify-dock-active #audify-songchange-badge {
          top: calc(106px + env(safe-area-inset-top, 0px)) !important;
        }
        .audify-badge-title-text {
          font-size: 13px !important;
        }
      }

      /* ------------------------------------------------------------- */
      /* 5. Interactive Card RGB Borders (.audify-rgb-card)            */
      /* Only interactive deck/wizard cards; hover gated cleanly       */
      /* ------------------------------------------------------------- */
      .audify-rgb-card {
        position: relative !important;
        z-index: 1 !important;
        transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
                    box-shadow 0.24s cubic-bezier(0.16, 1, 0.3, 1),
                    border-color 0.2s ease !important;
      }

      .audify-rgb-card::before {
        content: '' !important;
        position: absolute !important;
        inset: -1px !important;
        border-radius: inherit !important;
        padding: 1.5px !important;
        background: linear-gradient(135deg, #ff0055, #ffd000, #00ff87, #00f0ff, #7928ca, #ff0080) !important;
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0) !important;
        -webkit-mask-composite: xor !important;
        mask-composite: exclude !important;
        pointer-events: none !important;
        opacity: 0 !important;
        transition: opacity 0.24s cubic-bezier(0.16, 1, 0.3, 1) !important;
        z-index: 2 !important;
      }

      .audify-rgb-card::after {
        content: '' !important;
        position: absolute !important;
        inset: 0 !important;
        border-radius: inherit !important;
        background: radial-gradient(
          420px circle at var(--card-mouse-x, 50%) var(--card-mouse-y, 50%),
          rgba(255, 255, 255, 0.08),
          transparent 42%
        ) !important;
        pointer-events: none !important;
        opacity: 0 !important;
        transition: opacity 0.24s ease !important;
        z-index: 3 !important;
      }

      .audify-rgb-card.active::before,
      .audify-rgb-card[data-active="true"]::before {
        opacity: 0.9 !important;
      }

      .audify-rgb-card.active,
      .audify-rgb-card[data-active="true"] {
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55),
                    0 0 18px rgba(0, 240, 255, 0.22) !important;
      }

      @media (hover: hover) and (pointer: fine) {
        .audify-rgb-card:hover::before {
          opacity: 0.9 !important;
        }
        .audify-rgb-card:hover {
          transform: translateY(-2px) !important;
          box-shadow: 0 14px 32px rgba(0, 0, 0, 0.6),
                      0 0 20px rgba(0, 240, 255, 0.24) !important;
        }
        .audify-rgb-card:hover::after {
          opacity: 1 !important;
        }
      }

      /* Respect Reduced Motion Strictly */
      @media (prefers-reduced-motion: reduce) {
        #audify-rgb-aurora-border .audify-aurora-beam,
        #audify-rgb-aurora-border .audify-neon-streak,
        #audify-rgb-aurora-border .audify-corner-spark,
        #audify-rgb-aurora-border .audify-spark-trail-h,
        #audify-rgb-aurora-border .audify-spark-trail-v,
        #audify-shockwave-ring,
        #audify-chromatic-glitch,
        .audify-flash-aura,
        .audify-badge-led,
        .audify-badge-led-ring::before {
          animation: none !important;
          transition: none !important;
        }
        #audify-rgb-aurora-border .audify-aurora-obsidian-border,
        #audify-rgb-aurora-border .audify-aurora-inward-glow,
        #audify-rgb-aurora-border .audify-corner-flare,
        #audify-songchange-badge,
        .audify-rgb-card,
        .audify-rgb-card::before,
        .audify-rgb-card::after {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // -----------------------------------------------------------------------
  // 3. Viewport Perimeter RGB Border DOM Creation & Injection
  // -----------------------------------------------------------------------
  let borderRoot = null;
  let obsidianBorder = null;
  let inwardGlow = null;
  let cornerFlares = [];
  let shockwaveRing = null;
  let chromaticGlitch = null;
  let flashAura = null;

  function restartClassAnimation(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    requestAnimationFrame(() => {
      if (el && el.isConnected) {
        el.classList.add(cls);
      }
    });
  }

  function clearBadgeTimers() {
    if (badgeDismissTimer) {
      clearTimeout(badgeDismissTimer);
      badgeDismissTimer = null;
    }
    if (badgeExitTimer) {
      clearTimeout(badgeExitTimer);
      badgeExitTimer = null;
    }
  }

  function ensureBorderDOM() {
    if (!document.body) return;
    injectStyles();

    if (!borderRoot || !borderRoot.isConnected) {
      borderRoot = document.getElementById('audify-rgb-aurora-border');
      if (!borderRoot) {
        borderRoot = document.createElement('div');
        borderRoot.id = 'audify-rgb-aurora-border';
        borderRoot.setAttribute('aria-hidden', 'true');
        borderRoot.innerHTML = `
          <div class="audify-aurora-obsidian-border"></div>
          <div class="audify-aurora-inward-glow"></div>
          <div class="audify-aurora-beam audify-aurora-beam-top"></div>
          <div class="audify-aurora-beam audify-aurora-beam-right"></div>
          <div class="audify-aurora-beam audify-aurora-beam-bottom"></div>
          <div class="audify-aurora-beam audify-aurora-beam-left"></div>
          <div class="audify-neon-streak audify-neon-streak-top"></div>
          <div class="audify-neon-streak audify-neon-streak-right"></div>
          <div class="audify-neon-streak audify-neon-streak-bottom"></div>
          <div class="audify-neon-streak audify-neon-streak-left"></div>
          <div class="audify-corner-flare top-left"></div>
          <div class="audify-corner-flare top-right"></div>
          <div class="audify-corner-flare bottom-right"></div>
          <div class="audify-corner-flare bottom-left"></div>
          <div class="audify-corner-spark spark-tl top-left">
            <div class="audify-spark-core"></div>
            <div class="audify-spark-trail-h"></div>
            <div class="audify-spark-trail-v"></div>
          </div>
          <div class="audify-corner-spark spark-tr top-right">
            <div class="audify-spark-core"></div>
            <div class="audify-spark-trail-h"></div>
            <div class="audify-spark-trail-v"></div>
          </div>
          <div class="audify-corner-spark spark-br bottom-right">
            <div class="audify-spark-core"></div>
            <div class="audify-spark-trail-h"></div>
            <div class="audify-spark-trail-v"></div>
          </div>
          <div class="audify-corner-spark spark-bl bottom-left">
            <div class="audify-spark-core"></div>
            <div class="audify-spark-trail-h"></div>
            <div class="audify-spark-trail-v"></div>
          </div>
        `;
        document.body.prepend(borderRoot);
      }

      obsidianBorder = borderRoot.querySelector('.audify-aurora-obsidian-border');
      inwardGlow = borderRoot.querySelector('.audify-aurora-inward-glow');
      cornerFlares = Array.from(borderRoot.querySelectorAll('.audify-corner-flare'));
      applyBorderPattern(currentPatternIndex);
    }

    if (!shockwaveRing || !shockwaveRing.isConnected) {
      shockwaveRing = document.getElementById('audify-shockwave-ring');
      if (!shockwaveRing) {
        shockwaveRing = document.createElement('div');
        shockwaveRing.id = 'audify-shockwave-ring';
        shockwaveRing.setAttribute('aria-hidden', 'true');
        document.body.appendChild(shockwaveRing);
      }
    }

    if (!chromaticGlitch || !chromaticGlitch.isConnected) {
      chromaticGlitch = document.getElementById('audify-chromatic-glitch');
      if (!chromaticGlitch) {
        chromaticGlitch = document.createElement('div');
        chromaticGlitch.id = 'audify-chromatic-glitch';
        chromaticGlitch.setAttribute('aria-hidden', 'true');
        document.body.appendChild(chromaticGlitch);
      }
    }

    if (!flashAura || !flashAura.isConnected) {
      flashAura = document.getElementById('audify-flash-aura-el');
      if (!flashAura) {
        flashAura = document.createElement('div');
        flashAura.id = 'audify-flash-aura-el';
        flashAura.className = 'audify-flash-aura';
        flashAura.setAttribute('aria-hidden', 'true');
        document.body.appendChild(flashAura);
      }
    }
  }

  // -----------------------------------------------------------------------
  // 4. Pattern Controller & Switcher
  // -----------------------------------------------------------------------
  function resolvePattern(idxOrPattern) {
    if (idxOrPattern && typeof idxOrPattern === 'object') {
      const matched = AURORA_PATTERNS.findIndex(p => p.id === idxOrPattern.id);
      if (matched !== -1) {
        currentPatternIndex = matched;
        return AURORA_PATTERNS[matched];
      }
      const fallback = AURORA_PATTERNS[currentPatternIndex];
      return {
        ...fallback,
        name: idxOrPattern.name || fallback.name,
        tag: idxOrPattern.tag || idxOrPattern.name || fallback.tag,
        primaryColor: idxOrPattern.soft?.c1 || idxOrPattern.primaryColor || fallback.primaryColor,
        secondaryColor: idxOrPattern.soft?.c2 || idxOrPattern.secondaryColor || fallback.secondaryColor,
        glowColor: idxOrPattern.ambientGlow || idxOrPattern.glowColor || fallback.glowColor,
        flare1: idxOrPattern.soft?.c1 || fallback.flare1,
        flare2: idxOrPattern.soft?.c2 || fallback.flare2,
        shockwaveColor: idxOrPattern.ambientGlow || fallback.shockwaveColor,
        flashColor: idxOrPattern.ambientGlow || fallback.flashColor
      };
    }
    const idx = Number.isFinite(idxOrPattern) ? idxOrPattern : 0;
    currentPatternIndex = ((idx % AURORA_PATTERNS.length) + AURORA_PATTERNS.length) % AURORA_PATTERNS.length;
    return AURORA_PATTERNS[currentPatternIndex];
  }

  function applyBorderPattern(idxOrPattern) {
    const pattern = resolvePattern(idxOrPattern);
    if (!borderRoot) return pattern;

    AURORA_PATTERNS.forEach(p => borderRoot.classList.remove(p.className));
    borderRoot.classList.add(pattern.className);

    borderRoot.style.setProperty('--aurora-glow-color', pattern.glowColor);
    borderRoot.style.setProperty('--aurora-primary', pattern.primaryColor);
    borderRoot.style.setProperty('--flare-c1', pattern.flare1);
    borderRoot.style.setProperty('--flare-c2', pattern.flare2);
    borderRoot.style.setProperty('--badge-accent', pattern.primaryColor);
    borderRoot.style.setProperty('--badge-glow', pattern.glowColor);
    borderRoot.style.setProperty('--shockwave-color', pattern.shockwaveColor);

    return pattern;
  }

  // -----------------------------------------------------------------------
  // 5. Measure Drop (Beat 1 of 4) 4-Corner Strobe Sparks
  // -----------------------------------------------------------------------
  let sparkClearTimer = null;
  function triggerMeasureDropSparks() {
    if (isReducedMotion) return;
    ensureBorderDOM();
    if (!borderRoot) return;

    if (sparkClearTimer) {
      clearTimeout(sparkClearTimer);
      sparkClearTimer = null;
    }
    restartClassAnimation(borderRoot, 'audify-strobe-sparking');
    sparkClearTimer = setTimeout(() => {
      if (borderRoot) borderRoot.classList.remove('audify-strobe-sparking');
      sparkClearTimer = null;
    }, 420);
  }

  // -----------------------------------------------------------------------
  // 6. 260ms Chromatic RGB Displacement Glitch Trigger
  // -----------------------------------------------------------------------
  let glitchClearTimer = null;
  function triggerChromaticGlitch() {
    if (isReducedMotion) return;
    ensureBorderDOM();
    if (!chromaticGlitch) return;

    if (glitchClearTimer) {
      clearTimeout(glitchClearTimer);
      glitchClearTimer = null;
    }
    restartClassAnimation(chromaticGlitch, 'audify-glitch-active');
    glitchClearTimer = setTimeout(() => {
      if (chromaticGlitch) chromaticGlitch.classList.remove('audify-glitch-active');
      glitchClearTimer = null;
    }, 300);
  }

  // -----------------------------------------------------------------------
  // 7. Full-Screen Song Change FX (Shockwave + Glitch + Flash Aura)
  // -----------------------------------------------------------------------
  let shockwaveClearTimer = null;
  let flashClearTimer = null;
  function triggerSongChangeFX(pattern) {
    if (isReducedMotion) return;
    ensureBorderDOM();

    if (shockwaveRing) {
      shockwaveRing.style.setProperty('--shockwave-color', pattern.shockwaveColor || 'rgba(0, 240, 255, 0.7)');
      if (shockwaveClearTimer) clearTimeout(shockwaveClearTimer);
      restartClassAnimation(shockwaveRing, 'audify-shockwave-active');
      shockwaveClearTimer = setTimeout(() => {
        if (shockwaveRing) shockwaveRing.classList.remove('audify-shockwave-active');
        shockwaveClearTimer = null;
      }, 720);
    }

    triggerChromaticGlitch();

    if (flashAura) {
      flashAura.style.setProperty('--flash-color-1', pattern.flashColor || 'rgba(212, 255, 0, 0.32)');
      flashAura.style.setProperty('--flash-color-2', pattern.glowColor || 'rgba(0, 240, 255, 0.18)');
      if (flashClearTimer) clearTimeout(flashClearTimer);
      restartClassAnimation(flashAura, 'audify-flash-active');
      flashClearTimer = setTimeout(() => {
        if (flashAura) flashAura.classList.remove('audify-flash-active');
        flashClearTimer = null;
      }, 420);
    }
  }

  // -----------------------------------------------------------------------
  // 8. Glassmorphism Floating HUD Badge Toast (Zero Timer Race Conditions)
  // -----------------------------------------------------------------------
  function updateBadgeTitle(newTitle) {
    const clean = String(newTitle || '').trim();
    if (!clean) return;
    const titleEl = document.getElementById('audify-badge-title-el');
    if (titleEl) titleEl.textContent = clean;
  }

  function showSongChangeHUD(songInfo = {}, pattern) {
    ensureBorderDOM();
    let badge = document.getElementById('audify-songchange-badge');
    const isActuallyPlaying = Boolean(
      document.querySelector('main[data-paused], .deck[data-slot="live"]') ||
      window.__audifyBgDj?.state?.isPlaying
    );
    clearBadgeTimers();
    if (!isActuallyPlaying) {
      if (badge) badge.classList.remove('audify-badge-show', 'leaving');
      return;
    }

    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'audify-songchange-badge';
      badge.setAttribute('role', 'status');
      badge.setAttribute('aria-live', 'polite');
      document.body.appendChild(badge);
    }

    const title = (typeof songInfo === 'string' ? songInfo : (songInfo?.title || 'NEXT TRACK')).trim();
    let artist = typeof songInfo === 'object' ? (songInfo.artist || '') : '';
    let bpm = typeof songInfo === 'object' ? (songInfo.bpm || '') : '';

    if (!artist || !bpm) {
      try {
        const live = window.__nauxEngine?.liveDeck?.();
        if (live?.track) {
          if (!artist && live.track.artist) artist = live.track.artist;
          if (!bpm && (live.track.bpm || live.cue?.bpm)) bpm = live.track.bpm || live.cue?.bpm;
        }
      } catch (_) {}
    }
    if (!bpm && window.__audify_beat_analyzer) {
      try {
        const beat = window.__audify_beat_analyzer.update(0, performance.now());
        if (beat && beat.bpm) bpm = Math.round(beat.bpm);
      } catch (_) {}
    }
    if (!bpm) bpm = 128;

    const activePattern = pattern || AURORA_PATTERNS[currentPatternIndex];
    const themeName = activePattern.tag || activePattern.name || 'PRISMATIC RGB';

    badge.classList.remove('leaving', 'audify-badge-show');
    badge.style.setProperty('--badge-accent', activePattern.primaryColor || '#D4FF00');
    badge.style.setProperty('--badge-glow', activePattern.glowColor || 'rgba(0, 240, 255, 0.32)');

    badge.innerHTML = `
      <div class="audify-badge-led-ring">
        <div class="audify-badge-led"></div>
      </div>
      <div class="audify-badge-content">
        <div class="audify-badge-tag-row">
          <span class="audify-badge-accent">NOW PLAYING</span>
          <span class="audify-badge-pattern-pill" id="audify-badge-pattern-el">${escapeHtml(themeName)}</span>
          <span class="audify-badge-bpm-pill" id="audify-badge-bpm-el">${escapeHtml(bpm)} BPM</span>
        </div>
        <div class="audify-badge-title-text" id="audify-badge-title-el">${escapeHtml(title)}</div>
        ${artist ? `<div class="audify-badge-artist-text" id="audify-badge-artist-el">${escapeHtml(artist)}</div>` : ''}
      </div>
    `;

    if (isReducedMotion) {
      badge.classList.add('audify-badge-show');
    } else {
      requestAnimationFrame(() => {
        if (badge && badge.isConnected) {
          badge.classList.add('audify-badge-show');
        }
      });
    }

    badgeDismissTimer = setTimeout(() => {
      badgeDismissTimer = null;
      if (badge && badge.isConnected) {
        badge.classList.add('leaving');
        badgeExitTimer = setTimeout(() => {
          badgeExitTimer = null;
          if (badge && badge.isConnected) {
            badge.classList.remove('audify-badge-show', 'leaving');
          }
        }, 380);
      }
    }, 2850);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // -----------------------------------------------------------------------
  // 9. Audio-Reactive Beat Render Frame Hook (Zero-Repaint Opacity/Transform)
  // -----------------------------------------------------------------------
  let cachedStrokeColor = '';
  let cachedStreakOpacity = '';
  let cachedInwardOpacity = '';
  let cachedFlareScale = '';
  let cachedFlareOpacity = '';

  function onRenderFrame(beatPulse = 1.0, beatData = null) {
    if (!borderRoot || !borderRoot.isConnected || isReducedMotion) return;
    const activePattern = AURORA_PATTERNS[currentPatternIndex];
    const kickRatio = Math.min(1.0, Math.max(0, (beatPulse - 1.0) / 1.4));

    // Quantized border stroke color (only 3 states, zero box-shadow spread churn)
    let strokeColor;
    if (kickRatio > 0.6) {
      strokeColor = '#D4FF00';
    } else if (kickRatio > 0.22) {
      strokeColor = activePattern.primaryColor;
    } else {
      strokeColor = 'rgba(255, 255, 255, 0.08)';
    }

    if (strokeColor !== cachedStrokeColor) {
      cachedStrokeColor = strokeColor;
      borderRoot.style.setProperty('--audify-border-stroke', strokeColor);
    }

    // Quantize GPU-composited opacity changes to 0.05 steps
    const streakOpacity = (Math.round(Math.min(1.0, 0.34 + kickRatio * 0.66) * 20) / 20).toFixed(2);
    if (streakOpacity !== cachedStreakOpacity) {
      cachedStreakOpacity = streakOpacity;
      borderRoot.style.setProperty('--audify-streak-opacity', streakOpacity);
    }

    if (inwardGlow) {
      const inwardOp = (Math.round(Math.min(1.0, 0.55 + kickRatio * 0.45) * 20) / 20).toFixed(2);
      if (inwardOp !== cachedInwardOpacity) {
        cachedInwardOpacity = inwardOp;
        inwardGlow.style.opacity = inwardOp;
      }
    }

    if (cornerFlares && cornerFlares.length && window.innerWidth > 768) {
      const scale = (Math.round((1.0 + kickRatio * 0.25) * 20) / 20).toFixed(2);
      const opacity = (Math.round(Math.min(0.9, 0.45 + kickRatio * 0.4) * 20) / 20).toFixed(2);
      if (scale !== cachedFlareScale || opacity !== cachedFlareOpacity) {
        cachedFlareScale = scale;
        cachedFlareOpacity = opacity;
        const transformVal = `scale3d(${scale}, ${scale}, 1)`;
        for (let i = 0; i < cornerFlares.length; i++) {
          cornerFlares[i].style.transform = transformVal;
          cornerFlares[i].style.opacity = opacity;
        }
      }
    }

    // Measure Drop (Beat 1 of 4) Detection & Strobe Sparks Trigger
    const now = performance.now();
    if (beatData) {
      const barPhase = beatData.barPhase || 0;
      const beatNumber = Math.floor(barPhase * 4.0);
      const isBeat1 = beatNumber === 0;
      const isMeasureOnset = (isBeat1 && beatData.rawKick > 0.45) || (beatData.barDropImpulse && beatData.barDropImpulse > 0.55);

      if (isMeasureOnset && (now - lastMeasureDropTime > 600)) {
        lastMeasureDropTime = now;
        triggerMeasureDropSparks();
      }
      lastBarPhase = barPhase;
    } else if (beatPulse > 2.2 && (now - lastMeasureDropTime > 1500)) {
      lastMeasureDropTime = now;
      triggerMeasureDropSparks();
    }
  }

  // -----------------------------------------------------------------------
  // 10. Public Integration APIs & Song Change Listener
  // -----------------------------------------------------------------------
  function onSongChange(songInfo = {}) {
    const incomingPattern = songInfo && typeof songInfo === 'object' ? songInfo.pattern : null;
    const nextTarget = incomingPattern || ((currentPatternIndex + 1) % AURORA_PATTERNS.length);
    const pattern = applyBorderPattern(nextTarget);

    triggerSongChangeFX(pattern);
    showSongChangeHUD(songInfo, pattern);
  }

  // Throttled Pointer Spotlight Tracker (Hover-capable fine pointers only, 1 rAF per frame max)
  let pendingPointerEvent = null;
  let pointerRafScheduled = false;
  document.addEventListener('pointermove', (e) => {
    if (!isHoverCapable || isReducedMotion || e.pointerType !== 'mouse') return;
    pendingPointerEvent = e;
    if (pointerRafScheduled) return;
    pointerRafScheduled = true;
    requestAnimationFrame(() => {
      pointerRafScheduled = false;
      const ev = pendingPointerEvent;
      pendingPointerEvent = null;
      if (!ev || !ev.target || !ev.target.closest) return;
      const card = ev.target.closest('.audify-rgb-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--card-mouse-x', `${ev.clientX - rect.left}px`);
      card.style.setProperty('--card-mouse-y', `${ev.clientY - rect.top}px`);
    });
  }, { passive: true });

  // Targeted Card Tagging (Explicit interactive deck/wizard option cards only — never arbitrary .grid > div)
  const CARD_SELECTOR = 'li a.flex.h-full.flex-col, main .grid > button, main .grid > a, [data-testid="song-card"], .audify-artist-card';
  let tagCardsRaf = 0;
  let cardObs = null;
  const observedCardContainers = new WeakSet();

  function observeCardContainer(el) {
    if (!cardObs || !el || observedCardContainers.has(el)) return;
    observedCardContainers.add(el);
    cardObs.observe(el, { childList: true, subtree: false });
  }

  function tagCards(scope) {
    const mainEl = document.querySelector('main');
    if (mainEl) observeCardContainer(mainEl);
    const root = scope && scope.querySelectorAll ? scope : (mainEl || document);
    const candidateCards = root.querySelectorAll(CARD_SELECTOR);
    for (let i = 0; i < candidateCards.length; i++) {
      const c = candidateCards[i];
      if (!c.classList.contains('audify-rgb-card')) {
        c.classList.add('audify-rgb-card');
      }
    }
  }

  function scheduleTagCards() {
    if (tagCardsRaf) return;
    tagCardsRaf = requestAnimationFrame(() => {
      tagCardsRaf = 0;
      tagCards();
    });
  }

  function setupCardObserver() {
    if (typeof MutationObserver !== 'undefined' && !cardObs) {
      cardObs = new MutationObserver(() => scheduleTagCards());
      observeCardContainer(document.getElementById('svelte') || document.body);
    }
    tagCards();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      ensureBorderDOM();
      setupCardObserver();
    });
  } else {
    ensureBorderDOM();
    setupCardObserver();
  }
  window.addEventListener('popstate', scheduleTagCards);

  window.addEventListener('audify:palette-change', (e) => {
    const pal = e?.detail?.palette;
    if (pal) {
      applyBorderPattern(pal);
    }
  });

  // Export on global window
  window.__audifyBorderInstance = {
    patterns: AURORA_PATTERNS,
    getCurrentPattern: () => AURORA_PATTERNS[currentPatternIndex],
    setPattern: (idxOrPattern) => applyBorderPattern(idxOrPattern),
    onSongChange,
    onRenderFrame,
    triggerSongChangeFX,
    triggerChromaticGlitch,
    triggerMeasureDropSparks,
    showSongChangeHUD,
    updateBadgeTitle
  };

  window.setAudifyBorderPattern = function(idx) {
    return applyBorderPattern(idx);
  };
})();
