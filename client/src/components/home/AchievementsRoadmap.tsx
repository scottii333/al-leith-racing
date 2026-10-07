"use client";

import { ChessKnightIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { SiteLink } from "@/components/shared/SiteLink";
import { clipDrawnTo } from "@/lib/animations/trail";
import { useScrollKnight } from "@/lib/animations/useScrollKnight";
import { cn } from "@/lib/utils";

import { CountryFlag, type CountryCode } from "./Flags";

export type Achievement = {
  key: string;
  country: CountryCode;
  category: string;
  horse: string;
  race: string;
  venue: string;
  detail: string;
  date: string;
  isoDate: string;
  image: StaticImageData;
  imageAlt: string;
  /** Where to centre the photo when it is cropped ("45% 50%"); centred when left out. */
  imagePosition?: string;
  /** A few short facts from the result ("Distance: 1,000m"), shown beside the path on the Achievements page. */
  facts?: { key: string; label: string; value: string }[];
};

type Layout = {
  width: number;
  height: number;
  marker: number;
  nodes: number[];
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const WAVELENGTH = 300;
const PATH_STEP = 4;
const NODE_SIZE = 16;
const NODE_OFFSET = 14;

export function AchievementsRoadmap({
  heading,
  intro,
  viewAllLabel,
  items,
}: {
  heading: string;
  intro: string;
  /** Link to the Achievements page; left out on that page itself. */
  viewAllLabel?: string;
  items: Achievement[];
}) {
  const trackRef = useRef<HTMLOListElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const clipRef = useRef<SVGRectElement>(null);
  const clipId = `roadmap-${useId().replace(/:/g, "")}`;
  const [layout, setLayout] = useState<Layout | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    const rail = railRef.current;
    const marker = markerRef.current;
    if (!track || !rail || !marker) return;

    const measure = () => {
      const cards = track.querySelectorAll<HTMLElement>(":scope > li");
      setLayout({
        width: rail.offsetWidth,
        height: track.offsetHeight,
        marker: marker.offsetWidth,
        nodes: Array.from(cards, (card) => card.offsetTop + NODE_OFFSET),
      });
    };

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (!window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
    const cards = Array.from(
      track.querySelectorAll<HTMLElement>(":scope > li"),
    );

    const update = () => {
      const line = window.innerHeight * 0.5;
      let current = 0;
      cards.forEach((card, i) => {
        if (card.getBoundingClientRect().top <= line) current = i;
      });
      setActive(current);
    };

    const frame = requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    const cards = Array.from(
      track.querySelectorAll<HTMLElement>(":scope > li"),
    );
    cards.forEach((card) => {
      card.dataset.reveal = "hidden";
      card.getBoundingClientRect();
    });
    return () => cards.forEach((card) => delete card.dataset.reveal);
  }, []);

  const snake = useMemo(() => {
    if (!layout || layout.nodes.length === 0) return null;
    const startY = layout.nodes[0];
    const centerX = layout.width / 2;
    const amplitude = Math.max((layout.width - layout.marker) / 2, 0);
    const xAt = (y: number) =>
      centerX + amplitude * Math.sin((2 * Math.PI * (y - startY)) / WAVELENGTH);
    // How far the path moves sideways per pixel down, so the knight can turn with it.
    const slopeAt = (y: number) =>
      ((2 * Math.PI * amplitude) / WAVELENGTH) *
      Math.cos((2 * Math.PI * (y - startY)) / WAVELENGTH);

    const points: string[] = [];
    for (let y = startY; y <= layout.height; y += PATH_STEP) {
      points.push(`${points.length ? "L" : "M"}${xAt(y).toFixed(1)} ${y}`);
    }
    return { startY, xAt, slopeAt, path: points.join(" ") };
  }, [layout]);

  const getPosition = useCallback(
    (progress: number) => {
      if (!layout || !snake) return { x: 0, y: 0 };
      const half = layout.marker / 2;
      const endY = Math.max(layout.height - half, snake.startY);
      const y = snake.startY + progress * (endY - snake.startY);
      const slope = snake.slopeAt(y);
      // The knight faces the way the path is heading and leans into each bend.
      const facing = slope > 0 ? -1 : 1;
      const lean = (Math.atan(slope) * 180) / Math.PI;
      return {
        x: snake.xAt(y) - half,
        y: y - half,
        rotation: lean * 0.5,
        scaleX: facing,
      };
    },
    [layout, snake],
  );

  const latest = useRef({ layout, getPosition });
  useEffect(() => {
    latest.current = { layout, getPosition };
  }, [layout, getPosition]);

  // The knight reaching a win's dot is the moment its image swaps in and its card fades in.
  const handleProgress = useCallback((progress: number) => {
    const track = trackRef.current;
    const { layout: current, getPosition: position } = latest.current;
    if (!track || !current) return;
    if (track.getBoundingClientRect().top > window.innerHeight * 0.8) return;

    const knightY = position(progress).y + current.marker / 2;

    // The path behind the knight turns solid, as on the Achievements page.
    clipDrawnTo(clipRef.current, knightY);
    let reached = 0;
    current.nodes.forEach((y, i) => {
      if (knightY >= y - 1) reached = i;
    });
    const doc = document.scrollingElement;
    if (doc && doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 4) {
      reached = current.nodes.length - 1;
    }
    setActive(reached);
    track.querySelectorAll<HTMLElement>(":scope > li").forEach((card, i) => {
      if (i <= reached) card.dataset.reveal = "shown";
    });
  }, []);

  useScrollKnight(trackRef, markerRef, getPosition, handleProgress);

  return (
    <div>
      <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h2>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            {intro}
          </p>
        </div>
        {viewAllLabel && (
          <SiteLink
            href="/achievements"
            className="inline-flex h-11 shrink-0 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light dark:bg-beige-50 dark:hover:bg-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            {viewAllLabel}
          </SiteLink>
        )}
      </div>

      <div className="mt-12 lg:mt-16 lg:grid lg:grid-cols-[30rem_1fr] lg:items-start lg:gap-16">
        <div className="hidden lg:sticky lg:top-28 lg:block">
          <div className="relative aspect-4/5 max-h-[calc(100svh-9rem)] w-full overflow-hidden bg-navy-900/10">
            {items.map((item, i) => (
              <Image
                key={item.key}
                src={item.image}
                alt={item.imageAlt}
                fill
                sizes="480px"
                placeholder="blur"
                aria-hidden={i !== active}
                style={{ objectPosition: item.imagePosition }}
                className={cn(
                  "object-cover motion-safe:transition-opacity motion-safe:duration-700",
                  i === active ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </div>
        </div>

        <ol ref={trackRef} className="relative">
          <div
            ref={railRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-0 w-16 sm:w-24"
          >
            {snake && (
              <svg className="absolute inset-0 size-full overflow-visible">
                <path
                  d={snake.path}
                  fill="none"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray="0 9"
                  className="stroke-olive-500/60"
                />
                <clipPath id={clipId}>
                  <rect ref={clipRef} x={-2000} y={0} width={5000} height={0} />
                </clipPath>
                <path
                  d={snake.path}
                  fill="none"
                  strokeWidth={3}
                  strokeLinecap="round"
                  clipPath={`url(#${clipId})`}
                  data-roadmap-solid
                  className="stroke-primary motion-reduce:hidden dark:stroke-beige-100"
                />
              </svg>
            )}
            {snake &&
              layout?.nodes.map((y, i) => (
                <span
                  key={i}
                  style={{
                    left: snake.xAt(y) - NODE_SIZE / 2,
                    top: y - NODE_SIZE / 2,
                    width: NODE_SIZE,
                    height: NODE_SIZE,
                  }}
                  data-roadmap-node={i <= active ? "passed" : "ahead"}
                  className={cn(
                    "absolute flex items-center justify-center rounded-full border-2 transition-[background-color,border-color,box-shadow] duration-500",
                    i <= active
                      ? "border-primary bg-primary shadow-[0_0_0_5px] shadow-primary/15 dark:border-beige-100 dark:bg-beige-100 dark:shadow-beige-100/15"
                      : "border-olive-500/50 bg-background",
                  )}
                >
                  <span
                    className={cn(
                      "size-1 rounded-full transition-colors duration-500",
                      i <= active ? "bg-olive-200" : "bg-olive-500/50",
                    )}
                  />
                </span>
              ))}
            <span
              ref={markerRef}
              data-achievements-marker
              className={cn(
                "absolute top-0 left-0 z-10 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background sm:size-9",
                layout ? "opacity-100" : "opacity-0",
              )}
            >
              <ChessKnightIcon
                className="size-4 sm:size-5"
                strokeWidth={2.25}
              />
            </span>
          </div>

          {items.map((item, i) => (
            <li
              key={item.key}
              className="group/reveal relative ps-20 pb-14 last:pb-0 sm:ps-32 sm:pb-16 motion-safe:transition-[opacity,translate] motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] data-[reveal=hidden]:translate-y-12 data-[reveal=hidden]:opacity-0"
            >
              <div
                className={cn(
                  "relative border bg-beige-100/50 p-6 transition-[opacity,scale,border-color] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[reveal=hidden]/reveal:scale-[0.96] group-data-[reveal=hidden]/reveal:opacity-0 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:p-8 keep-light dark:bg-beige-100",
                  i === active ? "border-accent" : "border-accent/40",
                )}
              >
                <div className="transition-[opacity,translate] delay-300 duration-1000 ease-out group-data-[reveal=hidden]/reveal:translate-y-4 group-data-[reveal=hidden]/reveal:opacity-0 motion-reduce:transition-none">
                  <div className="relative mb-6 aspect-video overflow-hidden bg-navy-900/10 lg:hidden">
                    <Image
                      src={item.image}
                      alt={item.imageAlt}
                      fill
                      sizes="(min-width: 640px) 60vw, 80vw"
                      placeholder="blur"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <CountryFlag
                        code={item.country}
                        className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/10"
                      />
                      <span className="font-sans text-xs font-semibold tracking-[0.15em] text-accent uppercase">
                        {item.category}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="font-serif text-lg text-accent/70 italic"
                    >
                      No. {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                    {item.horse}
                  </h3>
                  <p className="mt-1.5 font-serif text-base text-muted-foreground italic">
                    {item.race} · {item.venue}
                  </p>
                  <p className="mt-4 max-w-xl text-sm text-pretty text-foreground/80">
                    {item.detail}
                  </p>
                  <p className="mt-6 flex items-center gap-3 font-mono text-xs tracking-wide text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-accent/30"
                    />
                    <time dateTime={item.isoDate}>{item.date}</time>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
