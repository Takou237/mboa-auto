import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export function CarSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 13.5H2.2a1.2 1.2 0 0 1-1.2-1.2V10c0-.9.6-1.7 1.5-2l3.8-1.1L9.6 3.5A2.5 2.5 0 0 1 11.5 2.7h7.3a2.5 2.5 0 0 1 2 .9l3.1 3.3 4.4.8c1 .2 1.7 1 1.7 2v2.6a1.2 1.2 0 0 1-1.2 1.2H27" />
      <path d="M10.5 13.5h11" />
      <path d="M8 7h15" />
      <circle cx="8" cy="14" r="2.5" />
      <circle cx="24" cy="14" r="2.5" />
    </svg>
  );
}

export function MotoSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="6.5" cy="14" r="3.3" />
      <circle cx="25.5" cy="14" r="3.3" />
      <path d="M6.5 14l4.5-6h6l2.5-3.5H22" />
      <path d="M11 8l-2-2.5H6.5" />
      <path d="M15 8l3.5 5.5h4.5" />
      <path d="M19.5 4.5L25.5 14" />
    </svg>
  );
}

export function CamperSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4.5 14H2.5a1 1 0 0 1-1-1V4.5a2 2 0 0 1 2-2h18a4 4 0 0 1 3.6 2.2l1.4 2.8 2.8.8a1.5 1.5 0 0 1 1.1 1.4V13a1 1 0 0 1-1 1h-2" />
      <path d="M10 14h12.5" />
      <rect x="4.5" y="5.5" width="5" height="3.5" rx="0.5" />
      <rect x="12" y="5.5" width="4.5" height="3.5" rx="0.5" />
      <path d="M21 5.5v4h4.5" />
      <circle cx="7.5" cy="14.5" r="2.5" />
      <circle cx="25" cy="14.5" r="2.5" />
    </svg>
  );
}

export function TruckSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 14H2.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1H20v11H10.5" />
      <path d="M20 6h5l3.5 3.5V13a1 1 0 0 1-1 1H26" />
      <path d="M20 14h1.5" />
      <path d="M20 9.5h8" />
      <circle cx="8" cy="14.5" r="2.5" />
      <circle cx="23.5" cy="14.5" r="2.5" />
    </svg>
  );
}

export function TrailerSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="4" width="21" height="10" rx="1" />
      <path d="M24 12h5.5v1.5" />
      <circle cx="10" cy="15.5" r="2.2" />
      <circle cx="16.5" cy="15.5" r="2.2" />
    </svg>
  );
}

export function VanSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 14H2.5a1 1 0 0 1-1-1V5.5a2 2 0 0 1 2-2H20l5 4 4 1.2a1.5 1.5 0 0 1 1 1.4V13a1 1 0 0 1-1 1h-2" />
      <path d="M10.5 14h11" />
      <path d="M19 4.5v3.5h6" />
      <circle cx="8" cy="14.5" r="2.5" />
      <circle cx="24" cy="14.5" r="2.5" />
    </svg>
  );
}

export function SemiTruckSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 13h6v-2h4.5V4.5a1.5 1.5 0 0 1 1.5-1.5h7.5l3 4 3 1a1.5 1.5 0 0 1 1 1.4V13a1 1 0 0 1-1 1H27" />
      <path d="M16 5.5h5.5l2 2.5H16V5.5z" />
      <circle cx="8.5" cy="14.5" r="2.3" />
      <circle cx="24.5" cy="14.5" r="2.3" />
    </svg>
  );
}

export function SemiTrailerSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="2" y="3.5" width="28" height="9.5" rx="1" />
      <path d="M7 13v3.5h-1.5" />
      <circle cx="17.5" cy="15" r="2" />
      <circle cx="22.5" cy="15" r="2" />
      <circle cx="27.5" cy="15" r="2" />
    </svg>
  );
}

export function BusSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5.5 14H3a1.5 1.5 0 0 1-1.5-1.5V5a2 2 0 0 1 2-2h24a2 2 0 0 1 2 2v7.5A1.5 1.5 0 0 1 28 14h-2" />
      <path d="M10.5 14h10.5" />
      <path d="M4.5 5.5h22v4h-22z" />
      <path d="M10 5.5v4M15.5 5.5v4M21 5.5v4" />
      <circle cx="8" cy="14.5" r="2.3" />
      <circle cx="23.5" cy="14.5" r="2.3" />
    </svg>
  );
}

export function TractorSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M8 10V4a1 1 0 0 1 1-1h6.5l1.5 5h6.5a1.5 1.5 0 0 1 1.5 1.5V13" />
      <path d="M21 8V5.5" />
      <circle cx="9.5" cy="13.5" r="4" />
      <circle cx="9.5" cy="13.5" r="1.2" />
      <circle cx="24" cy="15" r="2.5" />
    </svg>
  );
}

export function ExcavatorSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="13.5" width="14" height="3.5" rx="1.75" />
      <path d="M5 13.5V7a1 1 0 0 1 1-1h5l2 3.5v4" />
      <path d="M13 10l6-6 6 5-1.5 4.5 3 1.5-2.5 2-2.5-2" />
    </svg>
  );
}

export function ForkliftSilhouetteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 14V9.5h4l2-5h6l2 5v4.5" />
      <path d="M20 3v12.5h8.5" />
      <circle cx="7" cy="15" r="2.3" />
      <circle cx="16.5" cy="15" r="2.3" />
    </svg>
  );
}

/* Studio side-profile white vehicle illustrations for "Types de véhicules" cards */
export function StudioBodyVehicle({ type }: { type: string }) {
  const bodies: Record<string, { roof: string; win: string }> = {
    suv: {
      roof: 'M24 58 L28 42 Q32 34 48 33 L70 22 Q82 18 118 19 L146 29 Q164 33 170 43 L172 58 Z',
      win: 'M62 33 L74 23 L114 23 L136 33 Z',
    },
    coupe: {
      roof: 'M20 58 L24 44 Q28 38 50 36 L78 24 Q96 20 120 24 L148 35 Q168 38 172 47 L172 58 Z',
      win: 'M72 35 L82 25 L116 25 L134 35 Z',
    },
    monospace: {
      roof: 'M24 58 L26 36 Q28 24 42 22 L116 20 Q132 21 144 33 L166 40 Q172 43 172 58 Z',
      win: 'M36 35 L42 25 L116 24 L136 35 Z',
    },
    citadine: {
      roof: 'M28 58 L32 39 Q36 27 52 24 L106 23 Q124 25 138 35 L160 41 Q166 44 166 58 Z',
      win: 'M48 35 L54 27 L106 26 L126 35 Z',
    },
    berline: {
      roof: 'M20 58 L24 42 Q28 37 46 35 L72 22 Q90 19 118 22 L144 34 Q166 37 172 45 L172 58 Z',
      win: 'M66 34 L76 24 L116 24 L136 34 Z',
    },
    pickup: {
      roof: 'M20 58 L22 38 L78 38 L82 22 L124 22 L144 35 L168 39 Q172 42 172 58 Z',
      win: 'M86 35 L88 25 L120 25 L134 35 Z',
    },
    break: {
      roof: 'M22 58 L26 35 Q28 24 44 23 L114 22 Q128 23 142 34 L166 39 Q172 42 172 58 Z',
      win: 'M38 34 L44 26 L114 25 L134 34 Z',
    },
    cabriolet: {
      roof: 'M20 58 L24 43 Q28 38 56 37 L116 37 L124 26 L128 26 L122 37 L156 39 Q170 41 172 48 L172 58 Z',
      win: 'M116 37 L123 27 L127 27 L121 37 Z',
    },
  };

  const shape = bodies[type] ?? bodies.berline;

  return (
    <svg viewBox="0 0 192 80" className="mx-auto h-24 w-full max-w-[180px] drop-shadow-[0_10px_10px_rgba(0,0,0,0.85)]">
      {/* Ground shadow */}
      <ellipse cx="96" cy="64" rx="74" ry="5" fill="rgba(0,0,0,0.65)" />
      {/* White studio body */}
      <path d={shape.roof} fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1" />
      {/* Tinted windows */}
      <path d={shape.win} fill="#1F242D" />
      {/* Subtle body crease */}
      <path d="M34 45 L160 44" stroke="#D1D5DB" strokeWidth="0.9" opacity="0.8" />
      {/* Front & Rear wheels */}
      <g>
        <circle cx="52" cy="58" r="11.5" fill="#111317" stroke="#2D313B" strokeWidth="1.5" />
        <circle cx="52" cy="58" r="6.8" fill="#D1D5DB" />
        <circle cx="52" cy="58" r="2.5" fill="#374151" />
      </g>
      <g>
        <circle cx="142" cy="58" r="11.5" fill="#111317" stroke="#2D313B" strokeWidth="1.5" />
        <circle cx="142" cy="58" r="6.8" fill="#D1D5DB" />
        <circle cx="142" cy="58" r="2.5" fill="#374151" />
      </g>
    </svg>
  );
}
