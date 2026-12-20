import { useEffect, useRef } from "react";

/**
 * Custom SVG hanging dark-walnut wooden signboard for "Kriskart Secret Santa"
 * with a separate SVG ceiling spotlight cone + CSS radial-gradient glow.
 *
 * Scroll choreography (via requestAnimationFrame + GPU transforms/opacity):
 * - scrollY = 0: Signboard drops cleanly from ceiling, chains visible, spotlight ON.
 * - scrollY down: Smoothly retracts upward toward ceiling while spotlight dims OFF.
 * - Respects prefers-reduced-motion.
 */
export default function CeilingSignboard({ className = "" }) {
  const stageRef = useRef(null);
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
      const eased = progress * progress * (3 - 2 * progress); // smoothstep

      if (boardRef.current) {
        boardRef.current.style.transform = `translate3d(0, ${-eased * 140}px, 0) scale(${1 - eased * 0.08})`;
        boardRef.current.style.opacity = `${Math.max(0, 1 - eased * 1.15)}`;
      }
      if (lightRef.current) {
        lightRef.current.style.opacity = `${Math.max(0, 1 - eased * 1.6)}`;
        lightRef.current.style.transform = `scaleY(${1 - eased * 0.35})`;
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
    <div ref={stageRef} className={`csb-stage ${className}`}>
      {/* Separate CSS radial-gradient warm ceiling ambient glow */}
      <div ref={haloRef} className="csb-ambient-halo" aria-hidden="true" />

      {/* Separate SVG volumetric spotlight cone */}
      <svg
        ref={lightRef}
        className="csb-light-cone"
        viewBox="0 0 600 280"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="csbConeGrad" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#fff7d1" stopOpacity="0.62" />
            <stop offset="32%" stopColor="#fde68a" stopOpacity="0.26" />
            <stop offset="72%" stopColor="#f59e0b" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="csbRayGrad" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="245,0 355,0 590,280 10,280" fill="url(#csbConeGrad)" />
        <polygon points="268,0 286,0 175,280 110,280" fill="url(#csbRayGrad)" />
        <polygon points="314,0 332,0 490,280 425,280" fill="url(#csbRayGrad)" />
      </svg>

      {/* Main Custom SVG Hanging Wooden Signboard */}
      <div ref={boardRef} className="csb-board-mover">
        <svg
          className="csb-svg"
          viewBox="0 0 460 225"
          role="img"
          aria-label="Kriskart Secret Santa hanging wooden signboard"
        >
          <defs>
            {/* Dark walnut wood grain texture */}
            <linearGradient id="csbWoodBase" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6c3b1e" />
              <stop offset="48%" stopColor="#462411" />
              <stop offset="100%" stopColor="#261207" />
            </linearGradient>
            <pattern id="csbWoodGrain" width="120" height="24" patternUnits="userSpaceOnUse">
              <path d="M0 6 Q30 2 60 6 T120 6" stroke="#220f05" strokeWidth="1.2" fill="none" opacity="0.35" />
              <path d="M0 14 Q35 18 70 13 T120 15" stroke="#8f532c" strokeWidth="0.9" fill="none" opacity="0.22" />
              <path d="M0 21 Q25 19 60 22 T120 20" stroke="#1a0b03" strokeWidth="1" fill="none" opacity="0.28" />
            </pattern>
            {/* Metallic gold gradients */}
            <linearGradient id="csbGoldRim" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#855814" />
            </linearGradient>
            <linearGradient id="csbGoldText" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7d6" />
              <stop offset="38%" stopColor="#fde07a" />
              <stop offset="72%" stopColor="#d49e2a" />
              <stop offset="100%" stopColor="#8c5e12" />
            </linearGradient>
            <linearGradient id="csbSnowCap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e7dfd0" />
            </linearGradient>
            <linearGradient id="csbLampGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#422a12" />
              <stop offset="100%" stopColor="#b0842c" />
            </linearGradient>
            <filter id="csbShadow" x="-15%" y="-15%" width="130%" height="145%">
              <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#000000" floodOpacity="0.62" />
            </filter>
            <filter id="csbText3D" x="-10%" y="-10%" width="120%" height="130%">
              <feDropShadow dx="0" dy="3" stdDeviation="1.4" floodColor="#1d0d04" floodOpacity="0.92" />
            </filter>
            <radialGradient id="csbBulbGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ceiling Spotlight Fixture */}
          <g>
            <rect x="196" y="0" width="68" height="8" rx="3" fill="url(#csbLampGrad)" />
            <path d="M210 8 L250 8 L258 20 L202 20 Z" fill="url(#csbLampGrad)" stroke="#d4af37" strokeWidth="1" />
            <ellipse cx="230" cy="20" rx="26" ry="5" fill="#fff7d6" />
            <ellipse cx="230" cy="22" rx="44" ry="12" fill="url(#csbBulbGlow)" opacity="0.85" />
          </g>

          {/* Two Golden Hanging Chains */}
          <g stroke="url(#csbGoldRim)" strokeWidth="3.2" fill="none">
            {[0, 14, 28, 42].map((dy) => (
              <rect key={`l-${dy}`} x="128" y={2 + dy} width="8" height="16" rx="4" />
            ))}
            {[0, 14, 28, 42].map((dy) => (
              <rect key={`r-${dy}`} x="324" y={2 + dy} width="8" height="16" rx="4" />
            ))}
          </g>

          {/* Hanging Brass Rings */}
          <circle cx="132" cy="64" r="7" fill="none" stroke="url(#csbGoldRim)" strokeWidth="3" />
          <circle cx="328" cy="64" r="7" fill="none" stroke="url(#csbGoldRim)" strokeWidth="3" />

          {/* Main Dark Walnut Oval Signboard */}
          <g filter="url(#csbShadow)">
            <ellipse cx="230" cy="134" rx="166" ry="74" fill="url(#csbGoldRim)" />
            <ellipse cx="230" cy="134" rx="158" ry="67" fill="url(#csbWoodBase)" />
            <ellipse cx="230" cy="134" rx="158" ry="67" fill="url(#csbWoodGrain)" />
            <ellipse cx="230" cy="134" rx="150" ry="60" fill="none" stroke="#c9973e" strokeWidth="1.2" opacity="0.55" />
          </g>

          {/* Subtle Snow Cap Draping Top Edge */}
          <path
            d="M148 74 C172 58 205 56 230 58 C258 56 290 60 314 76 C302 80 288 73 276 76 C264 79 252 70 236 72 C220 74 205 68 188 74 C172 80 160 71 148 74 Z"
            fill="url(#csbSnowCap)"
            opacity="0.96"
          />

          {/* Decorative Left Holly Leaves & Crimson Berries */}
          <g transform="translate(52 106) rotate(-14)">
            <path d="M22 18 C10 2 0 4 -2 18 C6 20 14 26 22 18 Z" fill="#166534" stroke="#0d3b20" strokeWidth="1" />
            <path d="M22 18 C34 -2 46 4 46 20 C36 22 28 28 22 18 Z" fill="#15803d" stroke="#0d3b20" strokeWidth="1" />
            <path d="M22 18 C18 32 10 38 2 38 C10 26 16 24 22 18 Z" fill="#14532d" />
            <circle cx="19" cy="18" r="5" fill="#dc2626" />
            <circle cx="26" cy="15" r="4.5" fill="#b91c1c" />
            <circle cx="23" cy="23" r="4.5" fill="#ef4444" />
            <circle cx="17.5" cy="16.5" r="1.4" fill="#fecaca" />
          </g>

          {/* Decorative Right Chocolate Gift Box */}
          <g transform="translate(362 128) rotate(12)">
            <rect x="0" y="10" width="32" height="24" rx="3" fill="#5b2c17" stroke="#2d1308" strokeWidth="1.2" />
            <rect x="-2" y="6" width="36" height="8" rx="2" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1" />
            <rect x="13" y="6" width="6" height="28" fill="#eab308" />
            <path d="M16 6 C11 -2 4 -1 6 4 C8 7 13 6 16 6 Z" fill="#facc15" stroke="#a16207" strokeWidth="0.9" />
            <path d="M16 6 C21 -2 28 -1 26 4 C24 7 19 6 16 6 Z" fill="#facc15" stroke="#a16207" strokeWidth="0.9" />
          </g>

          {/* Cute Mini Santa Cap beside Kriskart */}
          <g transform="translate(154 88) rotate(-14)">
            <path d="M2 16 C4 6 12 1 20 3 C23 4 26 7 26 11 L23 12 C22 9 20 7 17 7 C12 6 8 10 7 16 Z" fill="#dc2626" />
            <rect x="0" y="14" width="18" height="4.5" rx="2.2" fill="#fffdf7" />
            <circle cx="25" cy="12" r="2.8" fill="#fffdf7" />
          </g>

          {/* Chocolate Star Accent (bottom-right) */}
          <g transform="translate(334 176) rotate(14)">
            <polygon
              points="0,-10 3,-3 10,-3 4,2 6,9 0,5 -6,9 -4,2 -10,-3 -3,-3"
              fill="#6e3819"
              stroke="#d4af37"
              strokeWidth="1.2"
            />
          </g>

          {/* Tiny Sparkle Stars */}
          <g fill="#fef08a" opacity="0.9">
            <path d="M112 150 L114 144 L116 150 L122 152 L116 154 L114 160 L112 154 L106 152 Z" />
            <path d="M336 96 L337.5 91 L339 96 L344 97.5 L339 99 L337.5 104 L336 99 L331 97.5 Z" />
            <circle cx="144" cy="176" r="2" />
            <circle cx="316" cy="172" r="1.8" />
          </g>

          {/* Golden 3D-Style Lettering */}
          <g filter="url(#csbText3D)" textAnchor="middle">
            <text
              x="238"
              y="107"
              fill="url(#csbGoldText)"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="800"
              fontSize="23"
              letterSpacing="1.4"
            >
              Kriskart
            </text>
            <text
              x="230"
              y="148"
              fill="url(#csbGoldText)"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontStyle="italic"
              fontWeight="900"
              fontSize="44"
              letterSpacing="0.8"
            >
              Secret
            </text>
            <text
              x="230"
              y="186"
              fill="url(#csbGoldText)"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontStyle="italic"
              fontWeight="900"
              fontSize="40"
              letterSpacing="0.8"
            >
              Santa
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
