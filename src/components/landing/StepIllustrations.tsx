/** Line drawings for the "Sådan kommer du i gang" steps, drawn in the text colour. No text except measurements. */

const INK = "currentColor";
/** Fills the pin's hole with the page background. */
const PAPER = "var(--lp-bg)";

const lineProps = {
  fill: "none",
  stroke: INK,
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Hatch({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0v7" stroke={INK} strokeWidth="1.3" />
      </pattern>
    </defs>
  );
}

/** Step 1: a profile with interests and a postcode. Phone on small screens, tablet on wider ones. */
export function ProfileIllustration() {
  return (
    <>
      <svg className="lp-ill-m" role="img" aria-label="Tegning: en telefon med profil, interesser og postnummer" viewBox="0 0 320 300" {...lineProps}>
        <Hatch id="lp-hatch1" />
        <rect x="90" y="20" width="140" height="260" rx="18" />
        <path d="M140 34h40" />
        <circle cx="160" cy="80" r="20" />
        <path d="M146 92c4-6 24-6 28 0" />
        <circle cx="160" cy="74" r="6" />
        <rect x="106" y="120" width="50" height="22" rx="11" fill="url(#lp-hatch1)" />
        <rect x="162" y="120" width="52" height="22" rx="11" />
        <rect x="106" y="150" width="64" height="22" rx="11" fill="url(#lp-hatch1)" />
        <rect x="176" y="150" width="38" height="22" rx="11" strokeDasharray="4 4" />
        <path d="M195 156v10M190 161h10" />
        <rect x="106" y="196" width="108" height="30" rx="6" />
        <path d="M116 211h40" strokeDasharray="2 5" />
      </svg>
      <svg className="lp-ill-d" role="img" aria-label="Tegning: en tablet med profil, interesser og postnummer" viewBox="0 0 320 300" {...lineProps}>
        <Hatch id="lp-hatch1d" />
        <rect x="14" y="58" width="292" height="190" rx="20" />
        <rect x="34" y="72" width="252" height="162" rx="6" />
        <circle cx="24" cy="153" r="2.5" />
        <g transform="translate(12 0)">
          <circle cx="86" cy="138" r="24" />
          <circle cx="86" cy="131" r="7" />
          <path d="M70 152c5-8 27-8 32 0" />
          <path d="M66 178h40M70 190h32" strokeDasharray="2 5" />
          <rect x="128" y="102" width="50" height="22" rx="11" fill="url(#lp-hatch1d)" />
          <rect x="184" y="102" width="52" height="22" rx="11" />
          <rect x="128" y="130" width="64" height="22" rx="11" fill="url(#lp-hatch1d)" />
          <rect x="198" y="130" width="38" height="22" rx="11" strokeDasharray="4 4" />
          <path d="M217 136v10M212 141h10" />
          <rect x="128" y="168" width="108" height="30" rx="6" />
          <path d="M138 183h40" strokeDasharray="2 5" />
        </g>
      </svg>
    </>
  );
}

function Racket({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 208) rotate(-25) scale(1.3)`}>
      <ellipse cx="0" cy="-12" rx="11" ry="14" />
      <path d="M-5 -21v18M0 -25v26M5 -21v18M-9 -16h18M-11 -10h22M-9 -4h18" strokeWidth="1" />
      <path d="M0 2v18" strokeWidth="4" />
    </g>
  );
}

/** Step 2: two people 2 km apart who share an interest. */
export function BuddyIllustration() {
  return (
    <svg role="img" aria-label="Tegning: to personer 2 km fra hinanden, begge med en ketsjer" viewBox="0 0 320 300" {...lineProps}>
      <Hatch id="lp-hatch2" />
      <g transform="translate(0 16)">
        <circle cx="72" cy="110" r="44" />
        <circle cx="72" cy="96" r="13" />
        <path d="M48 132c8-14 40-14 48 0" />
        <circle cx="248" cy="110" r="44" fill="url(#lp-hatch2)" />
        <circle cx="248" cy="96" r="13" />
        <path d="M224 132c8-14 40-14 48 0" />
        <path d="M124 100v20M196 100v20M124 110h72" />
        <path d="M124 110l8-5M124 110l8 5M196 110l-8-5M196 110l-8 5" />
        <text x="160" y="94" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="13" fontWeight="600" fill={INK} stroke="none">
          2 km
        </text>
        <Racket x={72} />
        <Racket x={248} />
        <path d="M108 206h104" strokeDasharray="2 6" />
      </g>
    </svg>
  );
}

/** Step 3: two routes meeting at a pin, with a clock. */
export function MeetIllustration() {
  return (
    <svg role="img" aria-label="Tegning: to pile mødes ved en kortnål med et ur" viewBox="0 0 320 300" {...lineProps}>
      <Hatch id="lp-hatch3" />
      <path d="M20 240h280M20 200h280M80 140v140M240 140v140" strokeWidth="1" strokeDasharray="3 6" />
      <path d="M160 80c-26 0-44 20-44 42 0 30 44 74 44 74s44-44 44-74c0-22-18-42-44-42z" fill="url(#lp-hatch3)" />
      <circle cx="160" cy="122" r="14" style={{ fill: PAPER }} />
      <path d="M36 268c30-10 70-30 104-62" />
      <path d="M140 206l-14 2M140 206l-4 13" />
      <path d="M284 268c-30-10-70-30-104-62" />
      <path d="M180 206l14 2M180 206l4 13" />
      <circle cx="36" cy="268" r="8" fill={INK} />
      <circle cx="284" cy="268" r="8" fill={INK} />
      <circle cx="262" cy="56" r="30" />
      <path d="M262 40v16l11 7" />
    </svg>
  );
}
