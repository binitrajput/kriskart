import { useEffect, useRef } from "react";

/**
 * Hanging Kriskart Secret Santa wooden signboard with:
 * - Pure SVG ceiling spotlight fixture & two golden hanging chains
 * - High-res transparent signboard artwork (/assets/kriskart-signboard.png)
 * - Separate SVG volumetric light cone + CSS radial-gradient ambient glow
 * - Smooth requestAnimationFrame scroll-driven retraction & dimming
 */
export default function CeilingSignboard({ className = "", compact = false }) {
  const boardRef = useRef(null);
  const lightRef = useRef(null);
  const haloRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) return;

    let rafId = 0;

    function updateFromScroll() {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const progress = Math.min(1, Math.max(0, y / 260));
      const eased = progress * progress * (3 - 2 * progress);

      if (boardRef.current) {
        boardRef.current.style.transform = `translate3d(0, ${-eased * 140}px, 0) scale(${1 - eased * 0.08})`;
        boardRef.current.style.opacity = `${Math.max(0, 1 - eased * 1.15)}`;
      }
      if (lightRef.current) {
        lightRef.current.style.opacity = `${Math.max(0, 1 - eased * 1.6)}`;
        lightRef.current.style.transform = `translateX(-50%) scaleY(${1 - eased * 0.35})`;
      }
      if (haloRef.current) {
        haloRef.current.style.opacity = `${Math.max(0, 1 - eased * 1.4)}`;
      }
      rafId = 0;
    }

    function onScroll() {
      if (!rafId) rafId = requestAnimationFrame(updateFromScroll);
    }

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className={`csb-stage${compact ? " csb-compact" : ""} ${className}`}>
      {/* Separate CSS radial-gradient warm ceiling ambient glow */}
      <div ref={haloRef} className="csb-ambient-halo" aria-hidden="true" />

      {/* Separate SVG volumetric spotlight cone */}
      <svg
        ref={lightRef}
        className="csb-light-cone"
        viewBox="0 0 600 290"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="csbConeGrad" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#fff7d1" stopOpacity="0.6" />
            <stop offset="32%" stopColor="#fde68a" stopOpacity="0.24" />
            <stop offset="72%" stopColor="#f59e0b" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="csbRayGrad" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="245,0 355,0 590,290 10,290" fill="url(#csbConeGrad)" />
        <polygon points="268,0 286,0 175,290 110,290" fill="url(#csbRayGrad)" />
        <polygon points="314,0 332,0 490,290 425,290" fill="url(#csbRayGrad)" />
      </svg>

      {/* Ceiling Fixture + Chains + High-Res Signboard Artwork */}
      <div ref={boardRef} className="csb-board-mover">
        <svg className="csb-rig-svg" viewBox="0 0 460 72" aria-hidden="true">
          <defs>
            <linearGradient id="csbGoldChain" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#855814" />
            </linearGradient>
            <linearGradient id="csbLampGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#422a12" />
              <stop offset="100%" stopColor="#b0842c" />
            </linearGradient>
            <radialGradient id="csbBulbGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ceiling Spotlight Fixture */}
          <rect x="196" y="0" width="68" height="8" rx="3" fill="url(#csbLampGrad)" />
          <path d="M210 8 L250 8 L258 20 L202 20 Z" fill="url(#csbLampGrad)" stroke="#d4af37" strokeWidth="1" />
          <ellipse cx="230" cy="20" rx="26" ry="5" fill="#fff7d6" />
          <ellipse cx="230" cy="22" rx="44" ry="12" fill="url(#csbBulbGlow)" opacity="0.88" />

          {/* Two Golden Hanging Chains */}
          <g stroke="url(#csbGoldChain)" strokeWidth="3.2" fill="none">
            {[0, 14, 28, 42, 56].map((dy) => (
              <rect key={`l-${dy}`} x="128" y={2 + dy} width="8" height="16" rx="4" />
            ))}
            {[0, 14, 28, 42, 56].map((dy) => (
              <rect key={`r-${dy}`} x="324" y={2 + dy} width="8" height="16" rx="4" />
            ))}
          </g>
        </svg>

        <img
          src="/assets/kriskart-signboard.png"
          alt="Kriskart Secret Santa"
          className="csb-sign-img"
        />
      </div>
    </div>
  );
}
