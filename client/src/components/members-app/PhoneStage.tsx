"use client";

import {
  Calendar,
  CircleUser,
  Heart,
  MessageCircle,
  Search,
  SlidersHorizontal,
  SquarePlay,
  Users,
  type LucideIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/lib/animations/useReducedMotion";
import type { PhoneScreens } from "@/lib/phone-screens";
import { cn } from "@/lib/utils";

import { createScreens, type IconName, type Theme } from "./draw-screens";

// three.js is large, so it downloads only in the browser and only for this page.
const PhoneCarousel3D = dynamic(() => import("./PhoneCarousel3D"), {
  ssr: false,
});

export type StageLabels = {
  label: string;
  choose: string;
  screens: [string, string, string];
};

const AUTO_TURN_MS = 4500;
const PAUSE_AFTER_TOUCH_MS = 7000;

/** The web's closest match to each icon in the app (SF Symbols are for Apple devices only). */
const PHONE_ICONS: [Exclude<IconName, "horses">, LucideIcon][] = [
  ["updates", SquarePlay],
  ["races", Calendar],
  ["trainers", Users],
  ["account", CircleUser],
  ["search", Search],
  ["filter", SlidersHorizontal],
  ["like", Heart],
  ["comment", MessageCircle],
];
/** The app's own horse head, the same picture its Android menu uses. */
const HORSE_ICON = "/images/app/horse-tab.png";

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Turns the hidden icons on the page into pictures the screens can draw. */
function iconSources(box: HTMLElement) {
  const sources = { horses: HORSE_ICON } as Record<IconName, string>;
  for (const svg of box.querySelectorAll<SVGSVGElement>("svg[data-icon]")) {
    const markup = new XMLSerializer().serializeToString(svg);
    sources[svg.dataset.icon as IconName] =
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  }
  return sources;
}

/**
 * The phones beside the heading, and the buttons that bring a screen to the
 * front. Without WebGL the same screens show as flat pictures.
 */
export function PhoneStage({
  screens,
  labels,
}: {
  screens: PhoneScreens;
  labels: StageLabels;
}) {
  const reduceMotion = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const theme: Theme = resolvedTheme === "light" ? "light" : "dark";
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<{
    canvases: HTMLCanvasElement[];
    setTheme: (theme: Theme) => void;
    webgl: boolean;
  } | null>(null);
  const [paint, setPaint] = useState(0);
  const [visible, setVisible] = useState(true);
  const lastTouch = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const icons = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
    stage?.setTheme(theme);
  }, [theme, stage]);

  // Waits until the browser is idle, so the heading and buttons always appear first.
  useEffect(() => {
    let done = false;
    const start = () => {
      if (done || !icons.current) return;
      done = true;
      const made = createScreens(
        screens,
        iconSources(icons.current),
        themeRef.current,
        () => setPaint((n) => n + 1),
      );
      setStage({ ...made, webgl: hasWebGL() });
    };
    const idle = window.requestIdleCallback?.(start, { timeout: 1500 });
    const timer = idle === undefined ? window.setTimeout(start, 300) : 0;
    return () => {
      done = true;
      if (idle !== undefined) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [screens]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion || !visible || !stage?.webgl) return;
    const timer = window.setInterval(() => {
      if (Date.now() - lastTouch.current > PAUSE_AFTER_TOUCH_MS) {
        setIndex((i) => (i + 1) % 3);
      }
    }, AUTO_TURN_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion, visible, stage]);

  const touch = () => {
    lastTouch.current = Date.now();
  };

  return (
    <div
      ref={box}
      className="relative mx-auto aspect-[1/0.95] w-full max-w-xl lg:aspect-[1/1.02]"
    >
      <div
        aria-hidden
        className="absolute inset-[6%] rounded-full bg-radial from-olive-300/20 via-primary/10 to-transparent to-70%"
      />

      {stage?.webgl && (
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_50%_46%_at_50%_46%,black_55%,transparent)]">
          <PhoneCarousel3D
            canvases={stage.canvases}
            paint={paint}
            index={index}
            theme={theme}
            reduceMotion={reduceMotion}
            running={visible}
            label={labels.label}
            onPick={setIndex}
            onTouch={touch}
          />
        </div>
      )}

      {stage && !stage.webgl && (
        <FlatScreens
          canvases={stage.canvases}
          index={index}
          label={labels.label}
        />
      )}

      <div className="absolute inset-x-0 bottom-0 flex justify-center">
        <div
          role="group"
          aria-label={labels.choose}
          className="inline-flex gap-1 rounded-full border border-foreground/15 bg-background/80 p-1 backdrop-blur-md"
        >
          {labels.screens.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={index === i}
              onClick={() => {
                touch();
                setIndex(i);
              }}
              className="min-h-11 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {/* The icons the phone screens draw, read once from here; never shown. */}
      <div ref={icons} hidden>
        {PHONE_ICONS.map(([name, Icon]) => (
          <Icon
            key={name}
            data-icon={name}
            color="black"
            size={48}
            strokeWidth={1.9}
          />
        ))}
      </div>
    </div>
  );
}

/** The no-WebGL version: the chosen screen in the middle, the other two angled behind it. */
function FlatScreens({
  canvases,
  index,
  label,
}: {
  canvases: HTMLCanvasElement[];
  index: number;
  label: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className="absolute inset-x-0 top-0 bottom-20 flex items-center justify-center perspective-distant"
    >
      {canvases.map((canvas, i) => (
        <CanvasSlot key={i} canvas={canvas} place={(i - index + 3) % 3} />
      ))}
    </div>
  );
}

function CanvasSlot({
  canvas,
  place,
}: {
  canvas: HTMLCanvasElement;
  place: number;
}) {
  const slot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = slot.current;
    if (!element) return;
    element.replaceChildren(canvas);
    return () => element.replaceChildren();
  }, [canvas]);

  return (
    <div
      ref={slot}
      className={cn(
        "absolute w-[30%] max-w-52 overflow-hidden rounded-[1.6rem] border-[6px] border-navy-800 shadow-2xl transition-transform duration-500 motion-reduce:transition-none [&>canvas]:block [&>canvas]:h-auto [&>canvas]:w-full",
        place === 0 && "z-10",
        place === 1 && "translate-x-[70%] scale-90 -rotate-y-28",
        place === 2 && "translate-x-[-70%] scale-90 rotate-y-28",
      )}
    />
  );
}
