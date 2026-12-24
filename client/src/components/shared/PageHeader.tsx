import Image, { type StaticImageData } from "next/image";

import { Reveal } from "@/components/shared/Reveal";
import { cn } from "@/lib/utils";

type Photo = { image: StaticImageData; alt: string };

/**
 * The page's one h1 and a short factual lead. With `photos` (up to three, the
 * first the largest), the owner's photos sit beside it as a layered collage,
 * so the top of the page is never only text.
 */
export function PageHeader({
  heading,
  lead,
  photos,
}: {
  heading: React.ReactNode;
  lead: string;
  photos?: Photo[];
}) {
  const text = (
    <>
      <h1 className="font-serif text-4xl leading-[0.98] font-semibold min-[360px]:text-5xl tracking-tight text-balance text-foreground sm:text-6xl lg:text-7xl">
        {heading}
      </h1>
      <p className="mt-8 max-w-[62ch] text-lg text-pretty text-foreground/80">
        {lead}
      </p>
    </>
  );

  if (!photos?.length) {
    return (
      <header className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">{text}</header>
    );
  }

  return (
    <header className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[6fr_5fr] lg:gap-16 lg:px-8">
      <div className="min-w-0">{text}</div>

      <div className="relative aspect-5/4 w-full">
        {photos.slice(0, 3).map((photo, i) => (
          <Reveal
            key={photo.alt}
            delay={i * 150}
            className={cn(
              "absolute",
              i === 0 && "start-0 top-0 w-[74%]",
              i === 1 &&
                "end-0 top-[38%] z-10 w-[46%] border-4 border-background shadow-xl shadow-navy-900/15",
              i === 2 &&
                "start-[14%] bottom-0 z-20 w-[36%] border-4 border-background shadow-xl shadow-navy-900/15",
            )}
          >
            <div
              className={cn(
                "relative overflow-hidden bg-navy-900/10",
                i === 0 ? "aspect-4/3" : "aspect-3/2",
              )}
            >
              <Image
                src={photo.image}
                alt={photo.alt}
                fill
                sizes={
                  i === 0
                    ? "(min-width: 1024px) 380px, 74vw"
                    : "(min-width: 1024px) 240px, 46vw"
                }
                placeholder="blur"
                {...(i === 0
                  ? {
                      fetchPriority: "high" as const,
                      loading: "eager" as const,
                    }
                  : {})}
                className="object-cover"
              />
            </div>
          </Reveal>
        ))}
      </div>
    </header>
  );
}
