interface ScrapbookDoodleProps {
  compact?: boolean;
  className?: string;
}

/**
 * Hand-drawn inline SVG scrapbook doodle: an overflowing archival box of
 * forgotten screenshots with tape strips, ticket stub, and vermilion stamp mark.
 */
export function ScrapbookDoodle({ compact = false, className = '' }: ScrapbookDoodleProps) {
  return (
    <svg
      viewBox="0 0 260 170"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={compact ? `h-28 w-auto ${className}` : `h-36 w-auto sm:h-40 ${className}`}
    >
      {/* Subtle ground shadow lines */}
      <path
        d="M44 150 C88 154, 178 153, 218 148"
        stroke="#141413"
        strokeOpacity="0.18"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Tilted screenshot sheet peeking left */}
      <g transform="rotate(-14 96 76)">
        <rect
          x="64"
          y="34"
          width="66"
          height="82"
          rx="2"
          fill="#FAF7F2"
          stroke="#141413"
          strokeWidth="2.2"
        />
        <line x1="74" y1="50" x2="114" y2="50" stroke="#141413" strokeWidth="2" strokeLinecap="round" />
        <line x1="74" y1="60" x2="104" y2="60" stroke="#55524A" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="74" y="70" width="46" height="22" fill="#E4DDD0" stroke="#141413" strokeWidth="1.4" />
        {/* Tiny masking tape */}
        <rect x="82" y="27" width="28" height="10" fill="#DFD3B8" stroke="#141413" strokeWidth="1.2" transform="rotate(-4 96 32)" />
      </g>

      {/* Tilted screenshot sheet peeking right (vermilion ticket) */}
      <g transform="rotate(11 164 76)">
        <rect
          x="130"
          y="36"
          width="66"
          height="78"
          rx="2"
          fill="#FAF7F2"
          stroke="#141413"
          strokeWidth="2.2"
        />
        <line x1="140" y1="52" x2="182" y2="52" stroke="#E12F1D" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="140" y1="63" x2="176" y2="63" stroke="#55524A" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="140" y1="73" x2="168" y2="73" stroke="#55524A" strokeWidth="1.8" strokeLinecap="round" />
        {/* Tiny coupon box */}
        <rect x="140" y="83" width="44" height="14" stroke="#E12F1D" strokeWidth="1.5" strokeDasharray="3 2" />
      </g>

      {/* Center crisp card rising out */}
      <g transform="rotate(-2 130 68)">
        <rect
          x="95"
          y="22"
          width="70"
          height="84"
          rx="2"
          fill="#FAF7F2"
          stroke="#141413"
          strokeWidth="2.4"
        />
        <circle cx="110" cy="40" r="6" stroke="#E12F1D" strokeWidth="2" />
        <line x1="122" y1="38" x2="154" y2="38" stroke="#141413" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="122" y1="45" x2="146" y2="45" stroke="#55524A" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="104" y1="58" x2="154" y2="58" stroke="#141413" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="104" y1="68" x2="144" y2="68" stroke="#55524A" strokeWidth="1.8" strokeLinecap="round" />
        {/* Top tape strip */}
        <rect x="112" y="15" width="36" height="11" fill="#DFD3B8" stroke="#141413" strokeWidth="1.2" transform="rotate(2 130 20)" />
      </g>

      {/* Hand-drawn archival folder / box front */}
      <path
        d="M52 96 L108 96 L116 84 L208 84 L204 146 L56 146 Z"
        fill="#E4DDD0"
        stroke="#141413"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Front flap double crease */}
      <path
        d="M54 103 L206 103"
        stroke="#141413"
        strokeWidth="1.5"
        strokeDasharray="5 4"
      />
      {/* Label strip on box */}
      <rect
        x="96"
        y="114"
        width="68"
        height="20"
        fill="#FAF7F2"
        stroke="#141413"
        strokeWidth="1.8"
        transform="rotate(-1.5 130 124)"
      />
      <line x1="106" y1="124" x2="154" y2="124" stroke="#E12F1D" strokeWidth="2.2" strokeLinecap="round" />

      {/* Playful hand-drawn motion flicks / sparkles in ink & vermilion */}
      <path d="M36 52 L44 58 M34 65 L43 66" stroke="#141413" strokeWidth="2" strokeLinecap="round" />
      <path d="M214 48 L224 44 M218 59 L228 60" stroke="#E12F1D" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M214 114 C224 108, 229 119, 220 124"
        stroke="#141413"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M36 108 C27 104, 24 116, 34 118"
        stroke="#141413"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
