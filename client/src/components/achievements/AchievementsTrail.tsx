"use client";

import {
  ChessKnightIcon,
  CoinsIcon,
  HardHatIcon,
  type LucideIcon,
  MoveHorizontalIcon,
  RouteIcon,
  SproutIcon,
  TicketIcon,
  TimerIcon,
  UsersIcon,
} from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { type Achievement } from "@/components/home/AchievementsRoadmap";
import { CountryFlag } from "@/components/home/Flags";
import {
  buildTrailPath,
  clipDrawnTo,
  lengthAtY,
  type TrailStop,
} from "@/lib/animations/trail";
import { useScrollKnight } from "@/lib/animations/useScrollKnight";
import { cn } from "@/lib/utils";

type Layout = {
  width: number;
  height: number;
  sway: number;
  marker: number;
  stops: TrailStop[];
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const DESKTOP_QUERY = "(min-width: 1024px)";
/** How far the path runs from a card's edge: a share of the width on a computer, fixed on a phone. */
const DESKTOP_GAP = 0.14;
const MOBILE_GAP = 22;
/** How far the path sways either side of its lane. */
const DESKTOP_SWAY = 28;
const MOBILE_SWAY = 7;
const NODE_SIZE = 20;
/** The small sign in front of each kind of fact. */
const FACT_ICONS: Record<string, LucideIcon> = {
  distance: RouteIcon,
  margin: MoveHorizontalIcon,
  odds: TicketIcon,
  surface: SproutIcon,
  jockey: HardHatIcon,
  prize: CoinsIcon,
  time: TimerIcon,
  field: UsersIcon,
};
/** The space between a dot and its floating facts. */
const FACTS_GAP = 28;

/**
 * The Achievements page's roadmap: every win as a card with its photo, the
 * cards alternating sides. A dotted path runs beside each card and sweeps
 * across to the next one; the knight follows it as you scroll, the path turns
 * solid behind it, and each card (and its photo) appears once the knight has
 * crossed over to it. On a computer, a few short facts from the result float
 * beside each dot once the knight has passed it.
 */
export function AchievementsTrail({
  heading,
  intro,
  items,
}: {
  heading: string;
  intro: string;
  items: Achievement[];
}) {
  const trackRef = useRef<HTMLOListElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const clipRef = useRef<SVGRectElement>(null);
  const clipId = `trail-${useId().replace(/:/g, "")}`;
  const [layout, setLayout] = useState<Layout | null>(null);
  const [passed, setPassed] = useState(0);
  // The last dot the knight has really gone past (-1 before the first): its facts show.
  const [factsShown, setFactsShown] = useState(-1);

  useEffect(() => {
    const track = trackRef.current;
    const marker = markerRef.current;
    if (!track || !marker) return;

    const measure = () => {
      const width = track.offsetWidth;
      const desktop = window.matchMedia(DESKTOP_QUERY).matches;
      const gap = desktop ? width * DESKTOP_GAP : MOBILE_GAP;
      const stops = Array.from(
        track.querySelectorAll<HTMLElement>(":scope > li"),
        (li) => {
          const card = li.querySelector<HTMLElement>("[data-trail-card]")!;
          const left = li.offsetLeft + card.offsetLeft;
          const top = li.offsetTop + card.offsetTop;
          const right = left + card.offsetWidth;
          // The path runs on whichever side of the card has more room.
          const lane =
            (left + right) / 2 < width / 2 ? right + gap : left - gap;
          return {
            top,
            bottom: top + card.offsetHeight,
            lane,
            node: top + card.offsetHeight / 2,
          };
        },
      );
      setLayout({
        width,
        height: track.offsetHeight,
        sway: desktop ? DESKTOP_SWAY : MOBILE_SWAY,
        marker: marker.offsetWidth,
        stops,
      });
    };

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  // With reduced motion the knight rests, so the dot being read follows the screen instead.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !layout) return;
    if (!window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    const update = () => {
      const line = window.innerHeight * 0.5 - track.getBoundingClientRect().top;
      let current = -1;
      layout.stops.forEach((stop, i) => {
        if (stop.node <= line) current = i;
      });
      setPassed(Math.max(current, 0));
      setFactsShown(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [layout]);

  // Every card after the first waits for the knight.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    const cards = Array.from(
      track.querySelectorAll<HTMLElement>(":scope > li"),
    );
    cards.forEach((card, i) => {
      if (i > 0) card.dataset.reveal = "hidden";
    });
    return () => cards.forEach((card) => delete card.dataset.reveal);
  }, []);

  const path = useMemo(
    () => (layout ? buildTrailPath(layout.stops, layout.sway) : ""),
    [layout],
  );

  const getPosition = useCallback(
    (progress: number) => {
      const line = pathRef.current;
      if (!layout || !line || layout.stops.length === 0) return { x: 0, y: 0 };
      const { stops } = layout;
      const total = line.getTotalLength();
      const y = Math.min(
        Math.max(progress * layout.height, stops[0].top),
        stops[stops.length - 1].bottom,
      );
      const length = lengthAtY(line, total, y);
      const point = line.getPointAtLength(length);
      const ahead = line.getPointAtLength(Math.min(length + 3, total));
      const behind = line.getPointAtLength(Math.max(length - 3, 0));

      // The path behind the knight turns solid.
      clipDrawnTo(clipRef.current, y);

      // The knight faces the side it is heading to next and leans into each sweep.
      let at = 0;
      stops.forEach((stop, i) => {
        if (y >= stop.top) at = i;
      });
      const from = stops[at + 1] ? stops[at] : stops[at - 1];
      const to = stops[at + 1] ?? stops[at];
      const direction = from ? Math.sign(to.lane - from.lane) : 0;
      const lean =
        (Math.atan2(ahead.x - behind.x, ahead.y - behind.y) * 180) / Math.PI;
      const half = layout.marker / 2;
      return {
        x: point.x - half,
        y: point.y - half,
        rotation: lean * 0.4,
        scaleX: direction > 0 ? -1 : 1,
      };
    },
    [layout],
  );

  const latest = useRef(layout);
  useEffect(() => {
    latest.current = layout;
  }, [layout]);

  const handleProgress = useCallback((progress: number) => {
    const track = trackRef.current;
    const current = latest.current;
    if (!track || !current) return;

    const y = progress * current.height;
    const doc = document.scrollingElement;
    const atEnd =
      doc && doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 4;
    let reached = 0;
    let dot = -1;
    current.stops.forEach((stop, i) => {
      if (y >= stop.top - 1) reached = i;
      if (y >= stop.node) dot = i;
    });
    if (atEnd) reached = dot = current.stops.length - 1;
    setPassed(Math.max(dot, 0));
    setFactsShown(dot);
    track.querySelectorAll<HTMLElement>(":scope > li").forEach((card, i) => {
      if (i <= reached) card.dataset.reveal = "shown";
    });
  }, []);

  useScrollKnight(trackRef, markerRef, getPosition, handleProgress);

  return (
    <div>
      <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {heading}
      </h2>
      <p className="mt-3 max-w-xl text-base text-muted-foreground">{intro}</p>

      <ol ref={trackRef} className="relative mt-12 lg:mt-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {layout && (
            <svg className="absolute inset-0 size-full overflow-visible">
              <path
                ref={pathRef}
                d={path}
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
                d={path}
                fill="none"
                strokeWidth={3}
                strokeLinecap="round"
                clipPath={`url(#${clipId})`}
                data-trail-solid
                className="stroke-primary motion-reduce:hidden dark:stroke-beige-100"
              />
            </svg>
          )}
          {layout?.stops.map((stop, i) => (
            <span
              key={i}
              data-trail-node={i <= passed ? "passed" : "ahead"}
              style={{
                left: stop.lane - NODE_SIZE / 2,
                top: stop.node - NODE_SIZE / 2,
                width: NODE_SIZE,
                height: NODE_SIZE,
              }}
              className={cn(
                "absolute flex items-center justify-center rounded-full border-2 transition-[background-color,border-color,box-shadow] duration-500",
                i <= passed
                  ? "border-primary bg-primary shadow-[0_0_0_6px] shadow-primary/15 dark:border-beige-100 dark:bg-beige-100 dark:shadow-beige-100/15"
                  : "border-olive-500/50 bg-background",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full transition-colors duration-500",
                  i <= passed ? "bg-olive-200" : "bg-olive-500/50",
                )}
              />
            </span>
          ))}
          {/* The facts are in each card's result note too, so they are decoration for screen readers. */}
          {layout?.stops.map((stop, i) => {
            const facts = items[i]?.facts;
            if (!facts?.length) return null;
            // On the open side of the dot, away from its card.
            const toRight = stop.lane > layout.width / 2;
            return (
              <div
                key={i}
                data-trail-facts={i <= factsShown ? "shown" : "hidden"}
                style={{
                  top: stop.node,
                  ...(toRight
                    ? { left: stop.lane + NODE_SIZE / 2 + FACTS_GAP }
                    : {
                        right:
                          layout.width - stop.lane + NODE_SIZE / 2 + FACTS_GAP,
                      }),
                }}
                className="absolute hidden -translate-y-1/2 lg:block"
              >
                <div
                  className={cn(
                    "transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    i <= factsShown
                      ? "translate-x-0 opacity-100 delay-200"
                      : toRight
                        ? "-translate-x-3 opacity-0"
                        : "translate-x-3 opacity-0",
                  )}
                >
                  <div
                    style={{ animationDelay: `${-(i % 4) * 1.4}s` }}
                    className="relative motion-safe:animate-[trail-float_6s_ease-in-out_infinite]"
                  >
                    {/* A thin line back to the dot. */}
                    <span
                      className={cn(
                        "absolute top-1/2 h-px bg-accent/40 dark:bg-beige-100/30",
                        toRight ? "right-full" : "left-full",
                      )}
                      style={{ width: FACTS_GAP - 6 }}
                    />
                    {/* A racecard: the horse and its saddle-cloth number, then the facts. */}
                    <div className="keep-light w-60 overflow-hidden border border-accent/40 bg-background shadow-xl shadow-navy-900/10 dark:shadow-black/30">
                      <div className="flex items-center gap-2.5 bg-navy-900 px-3 py-2 text-beige-50">
                        <ChessKnightIcon
                          className="size-4 shrink-0 text-red-200"
                          strokeWidth={2}
                        />
                        <span className="min-w-0 flex-1 truncate font-serif text-sm italic">
                          {items[i].horse}
                        </span>
                        <span className="flex h-6 min-w-6 items-center justify-center bg-accent px-1 font-mono text-[11px] font-semibold text-accent-foreground tabular-nums">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </div>
                      {/* The same old-money cream as the win cards, in both themes. */}
                      <dl className="bg-beige-100/50 px-3 py-1 dark:bg-beige-100">
                        {facts.map((fact) => {
                          const Icon = FACT_ICONS[fact.key] ?? RouteIcon;
                          return (
                            <div
                              key={fact.key}
                              className="flex items-center gap-2.5 border-b border-dashed border-foreground/15 py-2 last:border-b-0"
                            >
                              <Icon
                                className="size-3.5 shrink-0 text-accent"
                                strokeWidth={2}
                              />
                              <dt className="font-mono text-[10px] tracking-[0.15em] text-muted-foreground uppercase">
                                {fact.label}
                              </dt>
                              <dd className="ms-auto text-end font-serif text-sm text-foreground">
                                {fact.value}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <span
            ref={markerRef}
            data-achievements-marker
            className={cn(
              "absolute top-0 left-0 z-10 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background sm:size-9",
              layout ? "opacity-100" : "opacity-0",
            )}
          >
            <ChessKnightIcon className="size-4 sm:size-5" strokeWidth={2.25} />
          </span>
        </div>

        {items.map((item, i) => (
          <li
            key={item.key}
            id={`win-${item.key}`}
            className={cn(
              "group/reveal relative scroll-mt-28 pb-16 last:pb-0 lg:w-[44%] lg:pb-24 motion-safe:transition-[opacity,translate] motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] data-[reveal=hidden]:translate-y-12 data-[reveal=hidden]:opacity-0",
              i % 2 === 0
                ? "ps-12 lg:ms-[6%] lg:ps-0"
                : "pe-12 lg:ms-[50%] lg:pe-0",
            )}
          >
            <article
              data-trail-card
              className={cn(
                "keep-light relative border bg-beige-100/50 p-1.5 transition-[border-color] duration-500 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 dark:bg-beige-100",
                i === passed ? "border-accent" : "border-accent/40",
              )}
            >
              <div className="relative aspect-video overflow-hidden bg-navy-900/10">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 480px, 90vw"
                  placeholder="blur"
                  className="object-cover motion-safe:transition-[opacity,scale] motion-safe:delay-200 motion-safe:duration-[1400ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[reveal=hidden]/reveal:scale-110 group-data-[reveal=hidden]/reveal:opacity-0"
                />
              </div>
              <div className="p-5 transition-[opacity,translate] delay-500 duration-1000 ease-out group-data-[reveal=hidden]/reveal:translate-y-4 group-data-[reveal=hidden]/reveal:opacity-0 motion-reduce:transition-none sm:p-7">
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
                <h3 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-foreground">
                  {item.horse}
                </h3>
                <p className="mt-1.5 font-serif text-base text-muted-foreground italic">
                  {item.race} · {item.venue}
                </p>
                <p className="mt-4 text-sm text-pretty text-foreground/80">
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
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
