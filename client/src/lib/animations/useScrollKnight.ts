"use client";

import { useEffect, useRef } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Where the knight sits, which way it leans (degrees) and faces (1 = left, -1 = right). */
export type KnightPosition = { x: number; y: number; rotation?: number; scaleX?: number };

/**
 * Moves `markerRef` to `getPosition(progress)` as the visitor scrolls through
 * `trackRef` (progress runs 0 → 1). GSAP + ScrollTrigger are dynamically
 * imported so they only load on pages that render this animation. With
 * reduced motion the marker simply rests at progress 0.
 */
export function useScrollKnight(
  trackRef: React.RefObject<HTMLElement | null>,
  markerRef: React.RefObject<HTMLElement | null>,
  getPosition: (progress: number) => KnightPosition,
  onProgress?: (progress: number) => void,
) {
  const positionRef = useRef(getPosition);
  const progressRef = useRef(onProgress);

  useEffect(() => {
    progressRef.current = onProgress;
  }, [onProgress]);
  const placeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    positionRef.current = getPosition;
    if (placeRef.current) {
      placeRef.current();
      return;
    }
    const marker = markerRef.current;
    if (!marker) return;
    const { x, y, rotation = 0, scaleX = 1 } = getPosition(0);
    marker.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg) scaleX(${scaleX})`;
  }, [getPosition, markerRef]);

  useEffect(() => {
    const track = trackRef.current;
    const marker = markerRef.current;
    if (!track || !marker) return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    let cancelled = false;
    let scrollTrigger: InstanceType<
      typeof import("gsap/ScrollTrigger").ScrollTrigger
    > | null = null;

    (async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      const place = (progress: number) => {
        gsap.set(marker, positionRef.current(progress));
        progressRef.current?.(progress);
      };

      scrollTrigger = ScrollTrigger.create({
        trigger: track,
        start: "top center",
        end: "bottom center",
        onUpdate: (self) => place(self.progress),
        onRefresh: (self) => place(self.progress),
      });

      const trigger = scrollTrigger;
      placeRef.current = () => place(trigger.progress);
      place(trigger.progress);
    })();

    return () => {
      cancelled = true;
      placeRef.current = null;
      scrollTrigger?.kill();
    };
  }, [trackRef, markerRef]);
}
