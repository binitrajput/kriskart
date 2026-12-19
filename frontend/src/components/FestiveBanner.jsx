/**
 * GPU-accelerated 8-second looping festive hero banner (60fps layered CSS/SVG).
 * Sequence:
 *   0.0s - 1.2s : Red & gold scalloped curtain lifts up
 *   0.8s - 4.8s : Pine trees, clouds, twinkling stars & "IT'S ALMOST CHRISTMAS"
 *   4.4s - 8.0s : Glowing full moon + Santa sleigh & reindeer flying left to right
 */
export default function FestiveBanner() {
  return (
    <div className="fb-stage" aria-label="It's almost Christmas festive banner">
      {/* Twinkling starfield */}
      <span className="fb-star fb-s1" aria-hidden="true" />
      <span className="fb-star fb-s2" aria-hidden="true" />
      <span className="fb-star fb-s3" aria-hidden="true" />
      <span className="fb-star fb-s4" aria-hidden="true" />
      <span className="fb-star fb-s5" aria-hidden="true" />
      <span className="fb-star fb-s6" aria-hidden="true" />

      {/* Layered pine trees (left & right) */}
      <svg className="fb-trees fb-trees-left" viewBox="0 0 180 120" aria-hidden="true">
        <polygon points="35,120 75,30 115,120" fill="#0d5c40" stroke="#d4af37" strokeWidth="1.2" />
        <polygon points="0,120 40,42 80,120" fill="#0f764e" stroke="#d4af37" strokeWidth="1.2" />
        <polygon points="72,120 108,52 144,120" fill="#0a4a34" stroke="#d4af37" strokeWidth="1" />
      </svg>
      <svg className="fb-trees fb-trees-right" viewBox="0 0 180 120" aria-hidden="true">
        <polygon points="65,120 105,30 145,120" fill="#0d5c40" stroke="#d4af37" strokeWidth="1.2" />
        <polygon points="100,120 140,42 180,120" fill="#0f764e" stroke="#d4af37" strokeWidth="1.2" />
        <polygon points="36,120 72,52 108,120" fill="#0a4a34" stroke="#d4af37" strokeWidth="1" />
      </svg>

      {/* Ornate clouds with gold trim */}
      <svg className="fb-cloud fb-cloud-left" viewBox="0 0 160 70" aria-hidden="true">
        <path
          d="M25,52 C12,52 8,38 20,32 C20,18 38,10 54,18 C64,6 92,8 100,22 C118,16 138,26 136,42 C148,46 144,58 128,58 L28,58 C18,58 16,52 25,52 Z"
          fill="#155e75"
          stroke="#e3c267"
          strokeWidth="2"
        />
      </svg>
      <svg className="fb-cloud fb-cloud-right" viewBox="0 0 160 70" aria-hidden="true">
        <path
          d="M25,52 C12,52 8,38 20,32 C20,18 38,10 54,18 C64,6 92,8 100,22 C118,16 138,26 136,42 C148,46 144,58 128,58 L28,58 C18,58 16,52 25,52 Z"
          fill="#155e75"
          stroke="#e3c267"
          strokeWidth="2"
        />
      </svg>

      {/* Title scene */}
      <div className="fb-title-layer">
        <div className="fb-title-sub">IT&apos;S ALMOST</div>
        <div className="fb-title-main">CHRISTMAS</div>
      </div>

      {/* Glowing full moon scene */}
      <div className="fb-moon" aria-hidden="true" />

      {/* Crisp vector Santa sleigh & 2 reindeer flying across the moon */}
      <svg
        className="fb-sleigh"
        viewBox="0 0 320 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Golden trail sparkles */}
        <circle cx="16" cy="70" r="2.2" fill="#fde68a" opacity="0.7" />
        <circle cx="30" cy="64" r="1.6" fill="#fef08a" opacity="0.55" />
        <circle cx="8" cy="76" r="1.5" fill="#d4af37" opacity="0.5" />

        {/* Sleigh runner (gold) */}
        <path
          d="M36 86 H112 C124 86 130 78 126 70"
          stroke="#fde68a"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path d="M52 86 L56 76 M96 86 L98 76" stroke="#e3c267" strokeWidth="2.8" strokeLinecap="round" />

        {/* Gift sack behind Santa */}
        <rect x="44" y="42" width="18" height="20" rx="3" fill="#15803d" stroke="#fde68a" strokeWidth="1.2" />
        <rect x="54" y="46" width="16" height="16" rx="2.5" fill="#d97706" stroke="#fef3c7" strokeWidth="1.2" />
        <line x1="53" y1="42" x2="53" y2="62" stroke="#fde68a" strokeWidth="1.4" />

        {/* Santa body & hat */}
        <path d="M74 68 C74 52 94 50 96 68 Z" fill="#dc2626" />
        <circle cx="86" cy="44" r="9" fill="#fde2c4" />
        <path d="M79 47 C80 56 93 56 94 47 Z" fill="#fff" />
        <path d="M76 41 C78 28 96 27 97 39 Z" fill="#b91c1c" />
        <rect x="75" y="38" width="22" height="5" rx="2.5" fill="#fff" />
        <circle cx="74" cy="30" r="3.2" fill="#fff" />
        {/* Waving hand */}
        <path d="M92 54 L106 42" stroke="#dc2626" strokeWidth="5.5" strokeLinecap="round" />
        <circle cx="107" cy="41" r="3.5" fill="#fff" />

        {/* Sleigh body (crimson with gold trim) */}
        <path
          d="M36 52 C42 74 54 78 72 78 H108 C118 78 122 68 118 58 H100 C96 66 86 68 72 64 C60 60 52 46 36 52 Z"
          fill="#b91c1c"
          stroke="#fde68a"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Golden harness reins */}
        <path
          d="M114 60 Q145 58 176 54 M176 54 Q212 52 246 48"
          stroke="#fde68a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Reindeer 1 (back) */}
        <g transform="translate(158, 34)">
          <ellipse cx="26" cy="24" rx="18" ry="9" fill="#92400e" stroke="#f5deb3" strokeWidth="1" />
          <path d="M38 20 L48 8" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="51" cy="8" rx="7" ry="4.5" fill="#92400e" />
          <circle cx="58" cy="8" r="2.2" fill="#dc2626" />
          {/* Antlers */}
          <path d="M47 4 L44 -4 M44 -4 L39 -2 M44 -4 L45 -9 M49 4 L50 -3" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" />
          {/* Running legs */}
          <path d="M14 30 L4 44 M20 31 L14 46 M34 30 L44 42 M40 28 L52 38" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
        </g>

        {/* Reindeer 2 (lead) */}
        <g transform="translate(228, 28)">
          <ellipse cx="26" cy="24" rx="18" ry="9" fill="#a16207" stroke="#f5deb3" strokeWidth="1" />
          <path d="M38 20 L48 8" stroke="#a16207" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="51" cy="8" rx="7" ry="4.5" fill="#a16207" />
          <circle cx="58" cy="8" r="2.6" fill="#ef4444" />
          {/* Antlers */}
          <path d="M47 4 L44 -4 M44 -4 L39 -2 M44 -4 L45 -9 M49 4 L50 -3" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" />
          {/* Running legs */}
          <path d="M14 30 L2 44 M20 31 L12 46 M34 30 L46 42 M40 28 L54 38" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      </svg>

      {/* Red & gold scalloped curtain lift */}
      <div className="fb-curtain" aria-hidden="true">
        <div className="fb-curtain-scallops" />
      </div>

      {/* Bottom fairy-light dotted border */}
      <div className="fb-fairy-border" aria-hidden="true" />
    </div>
  );
}
