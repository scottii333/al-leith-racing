"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import { useCallback, useState } from "react";

export type GalleryPhoto = { key: string; image: StaticImageData; alt: string };

const BUTTON =
  "inline-flex size-12 cursor-pointer items-center justify-center bg-beige-50/10 text-beige-50 backdrop-blur transition-colors hover:bg-beige-50/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige-50";

/**
 * The photographs as a tight collage; each one opens large in a full-screen
 * viewer with previous / next (buttons and arrow keys) and a close button.
 */
export function JumpingGallery({
  photos,
  labels,
}: {
  photos: GalleryPhoto[];
  labels: {
    /** "Enlarge photo: {alt}" with the {alt} already filled in, per photo. */
    open: string[];
    title: string;
    close: string;
    previous: string;
    next: string;
    /** "Photo 3 of 8", one per photo. */
    position: string[];
  };
}) {
  const [current, setCurrent] = useState<number | null>(null);
  const count = photos.length;

  const step = useCallback(
    (by: number) =>
      setCurrent((index) =>
        index === null ? index : (index + by + count) % count,
      ),
    [count],
  );

  const photo = current === null ? null : photos[current];

  return (
    <>
      <ul className="columns-2 gap-3 lg:columns-3 lg:gap-4">
        {photos.map((item, i) => (
          <li key={item.key} className="mb-3 break-inside-avoid lg:mb-4">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={labels.open[i]}
              onClick={() => setCurrent(i)}
              className="group relative block w-full cursor-zoom-in overflow-hidden bg-navy-900/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Image
                src={item.image}
                alt=""
                sizes="(min-width: 1024px) 380px, 50vw"
                placeholder="blur"
                className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-navy-950/0 transition-colors duration-500 group-hover:bg-navy-950/15"
              />
            </button>
          </li>
        ))}
      </ul>

      <DialogPrimitive.Root
        open={current !== null}
        onOpenChange={(open) => {
          if (!open) setCurrent(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-[110] bg-navy-950/95 transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <DialogPrimitive.Popup
            onKeyDown={(event) => {
              const forward =
                getComputedStyle(document.documentElement).direction === "rtl"
                  ? "ArrowLeft"
                  : "ArrowRight";
              const back =
                getComputedStyle(document.documentElement).direction === "rtl"
                  ? "ArrowRight"
                  : "ArrowLeft";
              if (event.key === forward) step(1);
              else if (event.key === back) step(-1);
            }}
            className="fixed inset-0 z-[120] flex flex-col text-beige-50 outline-none transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
          >
            <DialogPrimitive.Title className="sr-only">
              {labels.title}
            </DialogPrimitive.Title>
            <div className="flex items-center justify-between px-4 py-3 sm:px-6">
              <p
                role="status"
                className="font-mono text-xs tracking-[0.2em] tabular-nums"
              >
                {current !== null && labels.position[current]}
              </p>
              <DialogPrimitive.Close
                aria-label={labels.close}
                className={BUTTON}
              >
                <XIcon className="size-5" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>

            <div className="relative mx-4 mb-4 min-h-0 flex-1 sm:mx-16">
              {photo && (
                <Image
                  key={photo.key}
                  src={photo.image}
                  alt={photo.alt}
                  fill
                  sizes="100vw"
                  placeholder="blur"
                  className="object-contain"
                />
              )}
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label={labels.previous}
                className={`${BUTTON} absolute start-0 top-1/2 -translate-y-1/2 sm:-start-14`}
              >
                <ChevronLeftIcon
                  className="size-6 rtl:-scale-x-100"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label={labels.next}
                className={`${BUTTON} absolute end-0 top-1/2 -translate-y-1/2 sm:-end-14`}
              >
                <ChevronRightIcon
                  className="size-6 rtl:-scale-x-100"
                  aria-hidden="true"
                />
              </button>
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
