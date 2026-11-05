import { useEffect, useState } from 'react';

/** How long each photo stays, the same as the website. */
export const SLIDE_DURATION_MS = 4500;

/** The photo after this one, going back to the first after the last. */
export function nextSlideIndex(current: number, count: number): number {
  return count <= 0 ? 0 : (current + 1) % count;
}

/** Which photo to show now. It moves on by itself unless `autoplay` is false. */
export function useSlideShow(count: number, autoplay: boolean): number {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!autoplay) return;
    const timer = setInterval(
      () => setIndex((current) => nextSlideIndex(current, count)),
      SLIDE_DURATION_MS,
    );
    return () => clearInterval(timer);
  }, [autoplay, count]);

  return index;
}
