"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";

import { ComingSoonButton } from "@/components/shared/ComingSoonButton";
import { cn } from "@/lib/utils";

export type LeithJumpingSlide = { image: StaticImageData; alt: string };

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** How much extra scrolling each photo change takes, as a share of the screen height. */
const SCROLL_PER_SLIDE = 90;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(Math.max(value, min), max);

/**
 * Where the photo strip sits (0 = first photo, 1 = second…) for scroll
 * progress 0–1: each photo rests for a while, then slides across to the next.
 */
function stripPosition(progress: number, slides: number) {
  const along = progress * (slides - 1);
  const from = Math.min(Math.floor(along), slides - 2);
  const t = clamp((along - from - 0.3) / 0.4);
  return from + t * t * (3 - 2 * t);
}

/**
 * The homepage's Leith Jumping feature. While it is on screen the text column
 * stays put and the photo column changes through three photos, sliding across
 * sideways as you scroll. With "reduce motion" nothing is pinned: it is a
 * normal section and the photos are a swipeable row.
 */
export function LeithJumping({
  eyebrow,
  heading,
  text,
  cta,
  comingSoon,
  slides,
  progressLabels,
}: {
  eyebrow: string;
  heading: string;
  text: string;
  cta: string;
  comingSoon: string;
  slides: LeithJumpingSlide[];
  /** "Photo 1 of 3", "Photo 2 of 3"… one per photo, for screen readers. */
  progressLabels: string[];
}) {
  const section = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [near, setNear] = useState(false);
  const count = slides.length;

  // Load all the photos shortly before the section arrives, so none pops in while sliding.
  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150% 0px" },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = section.current;
    const track = strip.current;
    if (!root || !track || count < 2) return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    let target = 0;
    let current = 0;
    let frame = 0;
    let shown = -1;
    let before = performance.now();

    const render = (now: number) => {
      frame = 0;
      // Time-based easing: the same glide on a 60 Hz phone and a 120 Hz screen.
      const step = 1 - Math.exp(-Math.min(now - before, 64) / 110);
      before = now;
      current += (target - current) * step;
      if (Math.abs(target - current) < 0.0005) current = target;
      const position = stripPosition(current, count);
      track.style.transform = `translate3d(${(-position * 100) / count}%,0,0)`;
      const index = Math.round(position);
      if (index !== shown) {
        shown = index;
        setActive(index);
      }
      if (current !== target) frame = requestAnimationFrame(render);
    };

    const update = () => {
      const box = root.getBoundingClientRect();
      const total = box.height - window.innerHeight;
      target = total > 0 ? clamp(-box.top / total) : 0;
      if (!frame) {
        before = performance.now();
        frame = requestAnimationFrame(render);
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [count]);

  return (
    <section
      ref={section}
      aria-labelledby="leith-jumping-heading"
      style={
        {
          "--lj-height": `${100 + (count - 1) * SCROLL_PER_SLIDE}svh`,
        } as React.CSSProperties
      }
      className="relative h-(--lj-height) border-y border-navy-800 bg-navy-900 text-beige-100 motion-reduce:h-auto"
    >
      <div className="sticky top-0 grid h-svh grid-rows-[auto_minmax(0,1fr)] motion-reduce:static motion-reduce:h-auto motion-reduce:grid-rows-none lg:grid-cols-2 lg:grid-rows-1">
        {/* Column 1: stays in place while the photos change. */}
        <div className="flex flex-col justify-center px-4 pt-24 pb-6 sm:px-6 lg:ps-[max(2rem,calc((100vw-72rem)/2+2rem))] lg:pe-16 lg:pt-28 lg:pb-16 motion-reduce:py-16 motion-reduce:lg:py-28">
          <p className="flex items-center gap-4 font-serif text-lg text-red-200 italic">
            {eyebrow}
            <span
              aria-hidden="true"
              className="h-px w-16 bg-current opacity-40"
            />
          </p>
          <h2
            id="leith-jumping-heading"
            className="mt-3 font-serif text-4xl leading-[1.04] font-semibold tracking-tight text-balance sm:text-5xl lg:mt-4 lg:text-7xl"
          >
            {heading}
          </h2>
          <p className="mt-4 max-w-[46ch] text-base text-pretty opacity-80 lg:mt-6 lg:text-lg">
            {text}
          </p>
          <div className="mt-6 lg:mt-9">
            <ComingSoonButton
              comingSoon={comingSoon}
              className="group inline-flex h-12 items-center justify-center gap-3 bg-beige-50 px-7 text-sm font-semibold text-navy-900 transition-colors hover:bg-beige-200"
            >
              {cta}
              <span
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
              >
                →
              </span>
            </ComingSoonButton>
          </div>

          {/* Which photo is showing. */}
          <div className="mt-6 flex items-center gap-4 motion-reduce:hidden lg:mt-12">
            <span role="status" className="sr-only">
              {progressLabels[active]}
            </span>
            <span
              aria-hidden="true"
              className="font-mono text-xs tracking-[0.2em] tabular-nums"
            >
              {String(active + 1).padStart(2, "0")} /{" "}
              {String(count).padStart(2, "0")}
            </span>
            <span aria-hidden="true" className="flex flex-1 gap-2 lg:max-w-60">
              {slides.map((_, i) => (
                <span key={i} className="relative h-0.5 flex-1 bg-beige-100/20">
                  <span
                    className={cn(
                      "absolute inset-0 origin-left bg-beige-50 transition-transform duration-500 ease-out rtl:origin-right",
                      i <= active ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </span>
              ))}
            </span>
          </div>
        </div>

        {/* Column 2: the photos slide across sideways as you scroll. */}
        <div className="relative min-h-0 overflow-hidden motion-reduce:snap-x motion-reduce:overflow-x-auto motion-reduce:overscroll-x-contain">
          <div
            ref={strip}
            dir="ltr"
            style={{ width: `${count * 100}%` }}
            className="flex h-full will-change-transform"
          >
            {slides.map((slide, i) => (
              <div
                key={i}
                className="relative h-full shrink-0 snap-start motion-reduce:aspect-4/3 motion-reduce:h-auto lg:motion-reduce:aspect-auto lg:motion-reduce:min-h-136"
                style={{ width: `${100 / count}%` }}
              >
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  placeholder="blur"
                  loading={near ? "eager" : "lazy"}
                  className="object-cover"
                />
              </div>
            ))}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-navy-950/60 via-transparent to-transparent lg:bg-linear-to-r lg:from-navy-950/40"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 border border-beige-50/40 sm:inset-6"
          />
        </div>
      </div>
    </section>
  );
}
