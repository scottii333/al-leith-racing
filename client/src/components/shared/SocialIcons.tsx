"use client";

import { useId } from "react";

/** The brand pictures for the stable's social profiles. */
export function TikTokIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect width="24" height="24" rx="6" fill="#0a0a0a" />
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="23"
        rx="5.5"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.25"
      />
      <path
        fill="#25f4ee"
        d="M15.4 5.2c.5 1.6 1.5 2.6 3.1 2.8v2.1c-1.1 0-2.1-.3-3.1-.9v5.2a4.8 4.8 0 1 1-4.8-4.8c.3 0 .5 0 .8.1v2.2a2.6 2.6 0 1 0 1.8 2.5V5.2h2.2z"
        transform="translate(-.5 -.5)"
      />
      <path
        fill="#fe2c55"
        d="M15.4 5.2c.5 1.6 1.5 2.6 3.1 2.8v2.1c-1.1 0-2.1-.3-3.1-.9v5.2a4.8 4.8 0 1 1-4.8-4.8c.3 0 .5 0 .8.1v2.2a2.6 2.6 0 1 0 1.8 2.5V5.2h2.2z"
        transform="translate(.5 .5)"
      />
      <path
        fill="#fff"
        d="M15.4 5.2c.5 1.6 1.5 2.6 3.1 2.8v2.1c-1.1 0-2.1-.3-3.1-.9v5.2a4.8 4.8 0 1 1-4.8-4.8c.3 0 .5 0 .8.1v2.2a2.6 2.6 0 1 0 1.8 2.5V5.2h2.2z"
      />
    </svg>
  );
}

export function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect width="24" height="24" rx="6" fill="#1877f2" />
      <path
        fill="#fff"
        d="M13.4 20.5v-7h2.4l.4-2.8h-2.8V9c0-.8.3-1.4 1.4-1.4h1.5V5.2c-.3 0-1.1-.1-2.1-.1-2.2 0-3.7 1.3-3.7 3.7v2h-2.4v2.8h2.4v7h2.9z"
      />
    </svg>
  );
}

export function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  const gradient = `instagram-gradient-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <radialGradient id={gradient} cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285aeb" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill={`url(#${gradient})`} />
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="4"
        fill="none"
        stroke="#fff"
        strokeWidth="1.5"
      />
      <circle
        cx="12"
        cy="12"
        r="3.3"
        fill="none"
        stroke="#fff"
        strokeWidth="1.5"
      />
      <circle cx="16.2" cy="7.8" r="0.9" fill="#fff" />
    </svg>
  );
}

const ICONS = {
  instagram: InstagramIcon,
  tiktok: TikTokIcon,
  facebook: FacebookIcon,
};

/** The picture for one of the stable's social profiles. */
export function SocialIcon({
  name,
  className,
}: {
  name: keyof typeof ICONS;
  className?: string;
}) {
  const Icon = ICONS[name];
  return <Icon className={className} />;
}
