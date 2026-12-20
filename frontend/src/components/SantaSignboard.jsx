import { SantaCapIcon } from "./CartSheets";

/**
 * Reusable wooden/chocolate hanging signboard logo for Kriskart Secret Santa.
 * Pure HTML/CSS/SVG — crisp at any resolution and zero image bloat.
 */
export default function SantaSignboard({ compact = false }) {
  return (
    <div className={`santa-sign-wrap${compact ? " compact" : ""}`}>
      <div className="santa-sign-ropes" aria-hidden="true">
        <span className="santa-rope" />
        <span className="santa-rope" />
      </div>

      <div className="santa-sign-board">
        {/* Soft snow cap on top edge */}
        <div className="santa-sign-snow" aria-hidden="true" />

        {/* Left holly leaves & berries */}
        <svg
          className="santa-sign-holly"
          width="36"
          height="32"
          viewBox="0 0 36 32"
          fill="none"
          aria-hidden="true"
        >
          <path d="M18 16C12 8 4 8 2 14C6 16 10 22 18 16Z" fill="#166534" stroke="#0d3b20" strokeWidth="1" />
          <path d="M18 16C24 6 32 8 34 15C29 17 24 22 18 16Z" fill="#15803d" stroke="#0d3b20" strokeWidth="1" />
          <path d="M18 16C15 24 10 28 6 28C10 22 14 20 18 16Z" fill="#14532d" />
          <circle cx="16" cy="16" r="3.2" fill="#dc2626" />
          <circle cx="21" cy="15" r="2.8" fill="#b91c1c" />
          <circle cx="18.5" cy="19.5" r="2.8" fill="#ef4444" />
          <circle cx="15" cy="15" r="0.9" fill="#fecaca" />
        </svg>

        {/* Right mini gift box */}
        <svg
          className="santa-sign-gift"
          width="30"
          height="30"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          <rect x="4" y="12" width="24" height="16" rx="2.5" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1" />
          <rect x="2.5" y="9" width="27" height="5" rx="1.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <rect x="14" y="9" width="4" height="19" fill="#eab308" />
          <path d="M16 9C13 4 9 4 9 7.5C9 9.5 13 9 16 9Z" fill="#facc15" stroke="#a16207" strokeWidth="0.8" />
          <path d="M16 9C19 4 23 4 23 7.5C23 9.5 19 9 16 9Z" fill="#facc15" stroke="#a16207" strokeWidth="0.8" />
        </svg>

        <div className="santa-sign-brand">
          <SantaCapIcon size={compact ? 18 : 22} />
          <span>Kriskart</span>
        </div>
        <div className="santa-sign-title">Secret Santa</div>
      </div>
    </div>
  );
}

/**
 * Embossed golden pine-tree divider for parchment cards.
 */
export function ParchmentDivider() {
  return (
    <div className="parchment-divider" aria-hidden="true">
      <span className="pd-line" />
      <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
        <path d="M10 1L15 8H12.5L17 14H13.5L18 19H2L6.5 14H3L7.5 8H5L10 1Z" fill="#b8892b" opacity="0.88" />
        <rect x="8.8" y="19" width="2.4" height="3" fill="#8b621a" />
      </svg>
      <span className="pd-line" />
    </div>
  );
}
