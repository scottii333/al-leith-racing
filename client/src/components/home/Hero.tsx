"use client";

import { getImageProps, type StaticImageData } from "next/image";
import { useState, useSyncExternalStore } from "react";

import { SiteLink } from "@/components/shared/SiteLink";
import { cn } from "@/lib/utils";

import { CountryFlag, type CountryCode } from "@/components/shared/Flags";
import champion from "../../../public/images/hero/abu-dhabi-trophy-presentation-night.jpeg";
import championPortrait from "../../../public/images/hero/abu-dhabi-trophy-presentation-night-mobile.jpg";
import racing from "../../../public/images/hero/prix-de-l-abbaye-longchamp-2026-winners-circle.jpg";
import racingPortrait from "../../../public/images/hero/prix-de-l-abbaye-longchamp-2026-winners-circle-mobile.jpg";
import trainer from "../../../public/images/hero/uae-president-cup-morocco-podium.jpeg";
import trainerPortrait from "../../../public/images/hero/uae-president-cup-morocco-podium-mobile.jpg";

export type HeroSlideKey = "racing" | "trainer" | "champion";

export type HeroCountry = {
  code: CountryCode;
  label: string;
};

export type HeroSlide = {
  key: HeroSlideKey;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  alt: string;
  positionLabel: string;
  goToLabel: string;
};

const IMAGES: Record<
  HeroSlideKey,
  { landscape: StaticImageData; portrait: StaticImageData }
> = {
  racing: { landscape: racing, portrait: racingPortrait },
  trainer: { landscape: trainer, portrait: trainerPortrait },
  champion: { landscape: champion, portrait: championPortrait },
};

// Wider-than-tall screens get the landscape image, others the portrait one.
const LANDSCAPE_QUERY = "(min-aspect-ratio: 1/1)";

function HeroPicture({
  slideKey,
  alt,
  priority,
  className,
}: {
  slideKey: HeroSlideKey;
  alt: string;
  priority: boolean;
  className: string;
}) {
  // The first slide is the page's largest image (LCP). `priority`/`preload`
  // are deprecated or wrong for a <picture> that swaps landscape/portrait, so
  // it gets the browser's high-priority hint and eager loading instead.
  const common = {
    alt,
    fill: true,
    sizes: "100vw",
    placeholder: "blur" as const,
    ...(priority
      ? { fetchPriority: "high" as const, loading: "eager" as const }
      : {}),
  };
  const {
    props: { srcSet: landscapeSrcSet },
  } = getImageProps({ ...common, src: IMAGES[slideKey].landscape });
  const { props: portraitProps } = getImageProps({
    ...common,
    src: IMAGES[slideKey].portrait,
  });

  return (
    <picture>
      <source media={LANDSCAPE_QUERY} srcSet={landscapeSrcSet} />
      <img {...portraitProps} alt={alt} className={className} />
    </picture>
  );
}

const SLIDE_DURATION_MS = 4500;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function Hero({
  brandLine,
  countries,
  slides,
  ctas,
  labels,
}: {
  brandLine: string;
  countries: HeroCountry[];
  slides: HeroSlide[];
  ctas: { primary: string; secondary: string };
  labels: { region: string };
}) {
  const [index, setIndex] = useState(0);
  // Hidden slides mount only once shown or next up, so their images load lazily.
  const [shown, setShown] = useState<ReadonlySet<number>>(() => new Set([0]));

  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );

  const autoplay = !reducedMotion;
  const upNext = (index + 1) % slides.length;

  const goTo = (target: number) => {
    setIndex(target);
    setShown((previous) => new Set(previous).add(target));
  };
  const next = () => goTo(upNext);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={labels.region}
      className="relative isolate flex min-h-svh overflow-hidden bg-navy-950 text-beige-50"
    >
      {slides.map((slide, i) => {
        const active = i === index;
        return (
          <div
            key={slide.key}
            role="group"
            aria-roledescription="slide"
            aria-label={slide.positionLabel}
            aria-hidden={!active}
            className={cn(
              "absolute inset-0 -z-20 transition-opacity duration-700 ease-out",
              active ? "opacity-100" : "opacity-0",
            )}
          >
            {(shown.has(i) || (autoplay && i === upNext)) && (
              <HeroPicture
                slideKey={slide.key}
                alt={slide.alt}
                priority={i === 0}
                className={cn(
                  "object-cover transition-transform duration-5000 ease-out",
                  active ? "motion-safe:scale-105" : "scale-100",
                )}
              />
            )}
          </div>
        );
      })}

      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-36 bg-linear-to-b from-beige-50/85 via-beige-50/35 to-transparent dark:from-navy-900/85 dark:via-navy-900/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-navy-950/90 via-navy-950/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 from-navy-950/60 to-transparent ltr:bg-linear-to-r rtl:bg-linear-to-l"
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col justify-end px-4 pt-32 pb-36 sm:px-6 lg:px-8 lg:pb-40">
        <h1 className="mb-6 font-sans text-xs font-medium tracking-[0.3em] text-beige-100/90 uppercase">
          {brandLine}
        </h1>

        <div className="mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {countries.map((country, i) => (
            <span key={country.code} className="flex items-center gap-x-2.5">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className="size-1 rotate-45 bg-beige-100/50"
                />
              )}
              <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium tracking-[0.15em] text-beige-100/80 uppercase">
                <CountryFlag
                  code={country.code}
                  className="h-3 w-4.5 shrink-0 ring-1 ring-beige-50/25"
                />
                {country.label}
              </span>
            </span>
          ))}
        </div>

        <div aria-live={autoplay ? "off" : "polite"} className="grid max-w-2xl">
          {slides.map((slide, i) => {
            const active = i === index;
            return (
              <div
                key={slide.key}
                aria-hidden={!active}
                className={cn(
                  "[grid-area:1/1] transition-[opacity,transform] duration-500 ease-out",
                  active
                    ? "translate-y-0 opacity-100 delay-150"
                    : "pointer-events-none translate-y-4 opacity-0",
                )}
              >
                <p className="mb-4 font-serif text-base text-beige-100 italic sm:text-lg">
                  {slide.eyebrow}
                </p>
                <p className="font-serif text-4xl leading-[1.05] font-semibold tracking-tight text-balance text-beige-50 sm:text-5xl lg:text-7xl">
                  {slide.title}
                </p>
                <p className="mt-5 max-w-xl text-base text-pretty text-beige-100/85 sm:text-lg">
                  {slide.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <SiteLink
            href="/calendar"
            className="inline-flex h-12 items-center justify-center bg-beige-50 px-7 text-sm font-semibold text-navy-900 transition-colors hover:bg-white"
          >
            {ctas.primary}
          </SiteLink>
          <SiteLink
            href="/about"
            className="inline-flex h-12 items-center justify-center border border-beige-50/60 px-7 text-sm font-semibold text-beige-50 transition-colors hover:border-beige-50 hover:bg-beige-50/10"
          >
            {ctas.secondary}
          </SiteLink>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto flex max-w-7xl items-end gap-4 px-4 pb-8 sm:px-6 lg:px-8">
          <ol className="grid flex-1 grid-cols-3 gap-3 sm:gap-6">
            {slides.map((slide, i) => {
              const active = i === index;
              return (
                <li key={slide.key}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={slide.goToLabel}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "group block w-full text-start transition-colors",
                      active
                        ? "text-beige-50"
                        : "text-beige-100/60 hover:text-beige-50",
                    )}
                  >
                    <span className="relative block h-px w-full overflow-hidden bg-beige-50/30">
                      {active && (
                        <span
                          key={index}
                          onAnimationEnd={next}
                          style={{
                            animationDuration: `${SLIDE_DURATION_MS}ms`,
                          }}
                          className={cn(
                            "absolute inset-0 bg-beige-50 ltr:origin-left rtl:origin-right",
                            autoplay
                              ? "animate-[hero-progress_linear_forwards]"
                              : "",
                          )}
                        />
                      )}
                    </span>
                    <span className="mt-3 flex items-baseline gap-2 text-xs sm:text-sm">
                      <span className="font-mono tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="hidden font-medium sm:inline">
                        {slide.label}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
