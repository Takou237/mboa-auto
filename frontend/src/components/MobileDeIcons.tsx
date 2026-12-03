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

/* Photorealistic studio side-profile vehicle images for "Types de véhicules" cards */
const BODY_TYPE_LABELS: Record<string, string> = {
  berline: 'Berline',
  pickup: 'Pick-up 4x4',
  break: 'Break',
  cabriolet: 'Cabriolet / Roadster',
  suv: 'SUV / Off-road',
  coupe: 'Coupé / Sport',
  monospace: 'Monospace / Ludospace',
  citadine: 'Citadine',
};

export function StudioBodyVehicle({ type }: { type: string }) {
  const known = type in BODY_TYPE_LABELS ? type : 'berline';
  return (
    <div className="relative mx-auto h-28 w-full overflow-hidden rounded-lg bg-[#111215]">
      <img
        src={`/body-types/${known}.jpg`}
        alt={BODY_TYPE_LABELS[known]}
        loading="lazy"
        className="h-full w-full object-cover object-center"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111215]/70 via-transparent to-[#111215]/25" />
    </div>
  );
}
