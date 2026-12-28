type PawnProps = { hollow?: boolean; crown?: boolean; className?: string };

/** One playing piece. Its colour comes from the nearest `.seat-*` class. */
export function Pawn({ hollow, crown, className = "" }: PawnProps) {
  return (
    <svg viewBox="0 -14 40 66" className={`pawn ${hollow ? "hollow" : ""} ${className}`} aria-hidden="true">
      <ellipse className="pawn-foot" cx="20" cy="46.5" rx="17" ry="5" />
      <path
        className="pawn-body"
        d="M20 2.5a10.5 10.5 0 0 1 6 19.1c.8 9.7 9 12.4 9 21.4 0 3-7 5-15 5S5 46 5 43c0-9 8.2-11.7 9-21.4a10.5 10.5 0 0 1 6-19.1Z"
      />
      <path className="pawn-shade" d="M24 4.3a9 9 0 0 1 .6 16.2c.6 9 8.9 13.5 8.9 22.5 0 1.7-3 3-7.5 3.7 2.5-8-4.5-15-4-25.7 4.5-4.5 5-12 2-16.7Z" />
      {crown && <path className="pawn-crown" d="M10 2 8-9l7 4.5L20-12l5 7.5L32-9l-2 11Z" />}
    </svg>
  );
}

export function Star() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 2.5 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8-6.1-3.4-6.1 3.4 1.4-6.8-5.1-4.7 6.9-.8Z" />
    </svg>
  );
}

/** What a shop's phone is doing: ringing, or answered. */
export function Handset() {
  return (
    <svg viewBox="0 0 24 24" className="handset" fill="currentColor" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

export function Tick() {
  return (
    <svg viewBox="0 0 24 24" className="tick" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.8 5L19 7" />
    </svg>
  );
}

const line = {
  viewBox: "0 0 48 48",
  width: 44,
  height: 44,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
  "aria-hidden": true,
} as const;

export const ServiceIcon = {
  ac_repair: () => (
    <svg {...line}>
      <rect x="4" y="9" width="40" height="17" rx="3" />
      <path d="M9 20.5h30M14 32c0 4-3 4-3 8M24 32c0 4-3 4-3 8M34 32c0 4-3 4-3 8" />
    </svg>
  ),
  electrician: () => (
    <svg {...line}>
      <rect x="7" y="5" width="34" height="38" rx="3" />
      <path d="M13 12h9v14h-9zM26 12h9v14h-9zM13 19h9M26 19h9" />
      <circle cx="18" cy="35" r="1.8" />
      <circle cx="30" cy="35" r="1.8" />
    </svg>
  ),
  plumber: () => (
    <svg {...line}>
      <path d="M4 14h15V9h10v5h15v8H32c0 5-2.5 6-2.5 10h-8c0-6-2.5-10-7.5-10H4ZM16 4h16v5H16z" />
      <path d="M25.5 37c2 2.6 2.8 3.7 2.8 5a2.8 2.8 0 0 1-5.6 0c0-1.3.8-2.4 2.8-5Z" />
    </svg>
  ),
};
