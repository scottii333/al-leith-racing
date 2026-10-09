"use client";

import { useId } from "react";

import type { StableCountry, WinCountry } from "@/lib/countries";

/** The countries that have a flag here — every country the stable has horses or wins in. */
export type CountryCode = StableCountry | WinCountry;

function LibyaFlag(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 513 342" aria-hidden="true" {...props}>
      <path d="M0 0h513v342H0z" />
      <path fill="#D80027" d="M0 0h513v114H0z" />
      <path fill="#496E2D" d="M0 228h513v114H0z" />
      <g fill="#FFF">
        <path d="m281.4 150.7 9 12.3 14.5-4.7-9 12.4 9 12.3-14.5-4.7-9 12.3v-15.2l-14.5-4.7 14.5-4.7z" />
        <path d="M257 201.5c-17 0-30.9-13.8-30.9-30.9s13.8-30.9 30.9-30.9c5.3 0 10.3 1.3 14.7 3.7-6.9-6.7-16.2-10.8-26.6-10.8-21 0-38 17-38 38s17 38 38 38c10.3 0 19.7-4.1 26.6-10.8-4.4 2.4-9.4 3.7-14.7 3.7z" />
      </g>
    </svg>
  );
}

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
  libya: LibyaFlag,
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
