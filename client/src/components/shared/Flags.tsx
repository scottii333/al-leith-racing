"use client";

import { useId } from "react";

import type { RacingCountry } from "@/lib/countries";

/** The countries that have a flag here — the same list as the racing countries. */
export type CountryCode = RacingCountry;

function UaeFlag(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" {...props}>
      <rect width="24" height="16" fill="#fff" />
      <rect width="24" height="5.33" fill="#00732f" />
      <rect y="10.67" width="24" height="5.33" fill="#000" />
      <rect width="6" height="16" fill="#ff0000" />
    </svg>
  );
}

function UkFlag(props: React.SVGProps<SVGSVGElement>) {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" {...props}>
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="16" fill="#00247d" />
        <path d="M0,0 24,16 M24,0 0,16" stroke="#fff" strokeWidth="3.2" />
        <path d="M0,0 24,16 M24,0 0,16" stroke="#cf142b" strokeWidth="1.6" />
        <path d="M12,0 12,16 M0,8 24,8" stroke="#fff" strokeWidth="5.33" />
        <path d="M12,0 12,16 M0,8 24,8" stroke="#cf142b" strokeWidth="3.2" />
      </g>
    </svg>
  );
}

function FranceFlag(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" {...props}>
      <rect width="8" height="16" fill="#0055a4" />
      <rect x="8" width="8" height="16" fill="#fff" />
      <rect x="16" width="8" height="16" fill="#ef4135" />
    </svg>
  );
}

function MoroccoFlag(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" {...props}>
      <rect width="24" height="16" fill="#c1272d" />
      <path
        d="M12 4.6 13.94 10.57 8.86 6.88h6.28l-5.08 3.69z"
        fill="none"
        stroke="#006233"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const FLAGS: Record<
  CountryCode,
  (props: React.SVGProps<SVGSVGElement>) => React.JSX.Element
> = {
  uae: UaeFlag,
  uk: UkFlag,
  france: FranceFlag,
  morocco: MoroccoFlag,
};

export function CountryFlag({
  code,
  className,
}: {
  code: CountryCode;
  className?: string;
}) {
  const Flag = FLAGS[code];
  return <Flag className={className} />;
}
